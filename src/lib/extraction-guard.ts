import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { dbReconcileGemini, dbReserveGemini } from "@/lib/database-guards";

export const HARD_DAILY_SPEND_CAP_USD = 5.0;
export const IP_RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
export const MAX_REQUESTS_PER_IP = 10;
export const MAX_INPUT_TOKENS_BOUND = 4500;
export const MAX_OUTPUT_TOKENS_BOUND = 1200;

const LOCK_RETRY_MS = 15;
const LOCK_TIMEOUT_MS = 3000;
const STALE_LOCK_MS = 10_000;

interface GuardState {
  dateKey: string;
  spentUsd: number;
  ipRequests: Record<string, number[]>;
}

export interface ReserveBudgetResult {
  allowed: boolean;
  reason?: "rate_limit" | "daily_cap" | "storage_error";
  retryAfterSeconds?: number;
  dateKey: string;
  reservedCostUsd: number;
  reservationId?: string;
}

const GEMINI_MODEL_RATES: Record<
  string,
  { inputPerMillion: number; outputPerMillion: number }
> = {
  "gemini-3.5-flash-lite": { inputPerMillion: 0.3, outputPerMillion: 2.5 },
  "gemini-3.8-flash": { inputPerMillion: 1.5, outputPerMillion: 7.5 },
  "gemini-2.5-flash-lite": { inputPerMillion: 0.1, outputPerMillion: 0.4 },
};

const CONSERVATIVE_FALLBACK_RATES = {
  inputPerMillion: 1.5,
  outputPerMillion: 7.5,
};

export function getGeminiRates(model: string): {
  inputPerMillion: number;
  outputPerMillion: number;
} {
  return GEMINI_MODEL_RATES[model] ?? CONSERVATIVE_FALLBACK_RATES;
}

export function getDailySpendCapUsd(): number {
  const configured = Number(process.env.GEMINI_DAILY_SPEND_CAP_USD);
  if (!Number.isFinite(configured) || configured <= 0) {
    return HARD_DAILY_SPEND_CAP_USD;
  }
  return Math.min(HARD_DAILY_SPEND_CAP_USD, configured);
}

export function getUtcDateKey(nowMs = Date.now()): string {
  return new Date(nowMs).toISOString().slice(0, 10);
}

export function getDefaultGuardStatePath(): string {
  const configured = process.env.TOKENMETER_GUARD_STATE_PATH?.trim();
  if (configured) {
    return configured;
  }
  return path.join(os.tmpdir(), "tokenmeter-extraction-guard.json");
}

/**
 * Estimates a conservative upper-bound input token count and total request cost before calling Gemini.
 */
export function estimateMaxRequestCostUsd(
  model: string,
  totalPromptChars: number,
  maxOutputTokens = MAX_OUTPUT_TOKENS_BOUND,
): { estimatedInputTokens: number; reservedCostUsd: number } {
  const rates = getGeminiRates(model);
  // Reserve against the full accepted input bound. Character-to-token ratios
  // vary by language and content, so a heuristic could under-reserve spend.
  const estimatedInputTokens = MAX_INPUT_TOKENS_BOUND;
  const boundedOutputTokens = Math.min(
    MAX_OUTPUT_TOKENS_BOUND,
    Math.max(1, maxOutputTokens),
  );

  const inputCost = (estimatedInputTokens / 1_000_000) * rates.inputPerMillion;
  const outputCost =
    (boundedOutputTokens / 1_000_000) * rates.outputPerMillion;

  return {
    estimatedInputTokens,
    reservedCostUsd: Number((inputCost + outputCost).toFixed(8)),
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function acquireLock(lockPath: string): Promise<void> {
  await fs.mkdir(path.dirname(lockPath), { recursive: true });
  const deadline = Date.now() + LOCK_TIMEOUT_MS;

  while (true) {
    try {
      const handle = await fs.open(lockPath, "wx");
      await handle.writeFile(`${process.pid}:${Date.now()}`);
      await handle.close();
      return;
    } catch (error) {
      const code = (error as NodeJS.ErrnoException)?.code;
      if (code !== "EEXIST" && code !== "EPERM") {
        throw error;
      }

      if (Date.now() >= deadline) {
        throw new Error("Timed out acquiring guard lock");
      }

      if (code === "EPERM") {
        await sleep(LOCK_RETRY_MS);
        continue;
      }

      try {
        const stat = await fs.stat(lockPath);
        if (Date.now() - stat.mtimeMs > STALE_LOCK_MS) {
          await fs.unlink(lockPath).catch(() => undefined);
          continue;
        }
      } catch {
        // Lock was removed or pending delete on Windows; retry briefly.
        await sleep(LOCK_RETRY_MS);
        continue;
      }

      await sleep(LOCK_RETRY_MS);
    }
  }
}

async function releaseLock(lockPath: string): Promise<void> {
  await fs.unlink(lockPath).catch(() => undefined);
}

async function readGuardState(
  statePath: string,
  todayKey: string,
): Promise<GuardState> {
  try {
    const raw = await fs.readFile(statePath, "utf8");
    const parsed = JSON.parse(raw) as Partial<GuardState>;

    if (
      typeof parsed !== "object" ||
      parsed === null ||
      parsed.dateKey !== todayKey
    ) {
      return { dateKey: todayKey, spentUsd: 0, ipRequests: {} };
    }

    const spentUsd =
      typeof parsed.spentUsd === "number" &&
      Number.isFinite(parsed.spentUsd) &&
      parsed.spentUsd >= 0
        ? parsed.spentUsd
        : 0;

    const ipRequests: Record<string, number[]> = {};
    if (
      typeof parsed.ipRequests === "object" &&
      parsed.ipRequests !== null &&
      !Array.isArray(parsed.ipRequests)
    ) {
      for (const [ip, timestamps] of Object.entries(parsed.ipRequests)) {
        if (Array.isArray(timestamps)) {
          ipRequests[ip] = timestamps.filter(
            (t): t is number => typeof t === "number" && Number.isFinite(t),
          );
        }
      }
    }

    return { dateKey: todayKey, spentUsd, ipRequests };
  } catch (error) {
    const code = (error as NodeJS.ErrnoException)?.code;
    if (code === "ENOENT") {
      return { dateKey: todayKey, spentUsd: 0, ipRequests: {} };
    }
    return { dateKey: todayKey, spentUsd: 0, ipRequests: {} };
  }
}

async function writeGuardStateAtomically(
  statePath: string,
  state: GuardState,
): Promise<void> {
  const dir = path.dirname(statePath);
  await fs.mkdir(dir, { recursive: true });
  const tmpPath = path.join(
    dir,
    `${path.basename(statePath)}.${process.pid}.${Date.now()}.${Math.random()
      .toString(36)
      .slice(2, 8)}.tmp`,
  );
  await fs.writeFile(tmpPath, JSON.stringify(state), "utf8");
  await fs.rename(tmpPath, statePath);
}

/**
 * Concurrency-safe, file-backed reservation check for IP rate limit and <= $5 daily spending cap.
 */
export async function reserveExtractionBudget(params: {
  clientIp: string;
  model: string;
  promptChars: number;
  maxOutputTokens?: number;
  nowMs?: number;
  statePath?: string;
}): Promise<ReserveBudgetResult> {
  const nowMs = params.nowMs ?? Date.now();
  const dateKey = getUtcDateKey(nowMs);
  const statePath = params.statePath ?? getDefaultGuardStatePath();
  const lockPath = `${statePath}.lock`;

  const { reservedCostUsd } = estimateMaxRequestCostUsd(
    params.model,
    params.promptChars,
    params.maxOutputTokens ?? MAX_OUTPUT_TOKENS_BOUND,
  );
  const capUsd = getDailySpendCapUsd();

  if (!params.statePath) {
    try {
      const reservation = await dbReserveGemini({ ip: params.clientIp, dateKey, cost: reservedCostUsd, cap: capUsd });
      return reservation.allowed
        ? { allowed: true, dateKey, reservedCostUsd, reservationId: reservation.reservation_id ?? undefined }
        : { allowed: false, reason: reservation.reason === "daily_cap" ? "daily_cap" : reservation.reason === "rate_limit" ? "rate_limit" : "storage_error", retryAfterSeconds: reservation.retry_after_seconds ?? undefined, dateKey, reservedCostUsd: 0 };
    } catch {
      return { allowed: false, reason: "storage_error", dateKey, reservedCostUsd: 0 };
    }
  }

  try {
    await acquireLock(lockPath);
  } catch {
    return {
      allowed: false,
      reason: "storage_error",
      dateKey,
      reservedCostUsd: 0,
    };
  }

  try {
    const state = await readGuardState(statePath, dateKey);
    const cutoff = nowMs - IP_RATE_LIMIT_WINDOW_MS;

    // Prune expired IP timestamps across all keys so state remains bounded.
    const prunedIps: Record<string, number[]> = {};
    for (const [ip, timestamps] of Object.entries(state.ipRequests)) {
      const recent = timestamps.filter((t) => t > cutoff);
      if (recent.length > 0) {
        prunedIps[ip] = recent;
      }
    }

    const ipHistory = prunedIps[params.clientIp] ?? [];
    if (ipHistory.length >= MAX_REQUESTS_PER_IP) {
      const oldestRecent = ipHistory[0];
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((oldestRecent + IP_RATE_LIMIT_WINDOW_MS - nowMs) / 1000),
      );
      return {
        allowed: false,
        reason: "rate_limit",
        retryAfterSeconds,
        dateKey,
        reservedCostUsd: 0,
      };
    }

    if (state.spentUsd + reservedCostUsd > capUsd) {
      return {
        allowed: false,
        reason: "daily_cap",
        dateKey,
        reservedCostUsd: 0,
      };
    }

    prunedIps[params.clientIp] = [...ipHistory, nowMs];
    const nextState: GuardState = {
      dateKey,
      spentUsd: Number((state.spentUsd + reservedCostUsd).toFixed(8)),
      ipRequests: prunedIps,
    };

    await writeGuardStateAtomically(statePath, nextState);

    return {
      allowed: true,
      dateKey,
      reservedCostUsd,
    };
  } catch {
    return {
      allowed: false,
      reason: "storage_error",
      dateKey,
      reservedCostUsd: 0,
    };
  } finally {
    await releaseLock(lockPath);
  }
}

/**
 * Reconciles the pre-reserved maximum cost with the actual token usage reported by Gemini.
 */
export async function reconcileExtractionCost(params: {
  dateKey: string;
  reservedCostUsd: number;
  actualInputTokens: number;
  actualOutputTokens: number;
  model: string;
  statePath?: string;
  reservationId?: string;
}): Promise<void> {
  if (!params.statePath) {
    if (params.reservationId) {
      const rates = getGeminiRates(params.model);
      const actualCost = (Math.max(0, params.actualInputTokens) / 1_000_000) * rates.inputPerMillion + (Math.max(0, params.actualOutputTokens) / 1_000_000) * rates.outputPerMillion;
      await dbReconcileGemini(params.reservationId, Number(actualCost.toFixed(8))).catch(() => undefined);
    }
    return;
  }
  const statePath = params.statePath ?? getDefaultGuardStatePath();
  const lockPath = `${statePath}.lock`;
  const rates = getGeminiRates(params.model);
  const actualCostUsd =
    (Math.max(0, params.actualInputTokens) / 1_000_000) *
      rates.inputPerMillion +
    (Math.max(0, params.actualOutputTokens) / 1_000_000) *
      rates.outputPerMillion;

  try {
    await acquireLock(lockPath);
  } catch {
    return;
  }

  try {
    const state = await readGuardState(statePath, params.dateKey);
    if (state.dateKey !== params.dateKey) {
      return;
    }

    const adjusted = Math.max(
      0,
      state.spentUsd - params.reservedCostUsd + actualCostUsd,
    );
    await writeGuardStateAtomically(statePath, {
      ...state,
      spentUsd: Number(adjusted.toFixed(8)),
    });
  } catch {
    // Keep conservative reservation if reconciliation write fails.
  } finally {
    await releaseLock(lockPath);
  }
}
