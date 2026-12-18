import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { dbCompleteDedup, dbRateLimit, dbReserveDedup } from "@/lib/database-guards";

export const REPORT_RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
export const MAX_REPORT_REQUESTS_PER_IP = 10;
export const EMAIL_DEDUP_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
export const EMAIL_INFLIGHT_TIMEOUT_MS = 30 * 1000; // 30 seconds

const LOCK_RETRY_MS = 15;
const LOCK_TIMEOUT_MS = 3000;
const STALE_LOCK_MS = 10_000;

export interface EmailDispatchEntry {
  status: "in_flight" | "sent";
  timestampMs: number;
  shareId: string;
}

interface ReportGuardState {
  ipRequests: Record<string, number[]>;
  emailDispatches: Record<string, EmailDispatchEntry>;
}

export interface ReportRateLimitResult {
  allowed: boolean;
  reason?: "rate_limit" | "storage_error";
  retryAfterSeconds?: number;
}

export interface ReserveEmailDispatchResult {
  allowed: boolean;
  reason?: "duplicate_submission" | "storage_error";
  existingShareId?: string;
}

export function getDefaultReportsGuardPath(): string {
  const configured = process.env.TOKENMETER_REPORTS_GUARD_PATH?.trim();
  if (configured) {
    return configured;
  }
  return path.join(os.tmpdir(), "tokenmeter-reports-guard.json");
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
        throw new Error("LOCK_TIMEOUT");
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

async function readState(statePath: string): Promise<ReportGuardState> {
  try {
    const raw = await fs.readFile(statePath, "utf8");
    const parsed = JSON.parse(raw) as Partial<ReportGuardState> | null;
    if (!parsed || typeof parsed !== "object") {
      return { ipRequests: {}, emailDispatches: {} };
    }

    const ipRequests: Record<string, number[]> = {};
    if (parsed.ipRequests && typeof parsed.ipRequests === "object") {
      for (const [ip, timestamps] of Object.entries(parsed.ipRequests)) {
        if (Array.isArray(timestamps)) {
          ipRequests[ip] = timestamps.filter(
            (ts): ts is number => typeof ts === "number" && Number.isFinite(ts),
          );
        }
      }
    }

    const emailDispatches: Record<string, EmailDispatchEntry> = {};
    if (
      parsed.emailDispatches &&
      typeof parsed.emailDispatches === "object"
    ) {
      for (const [key, entry] of Object.entries(parsed.emailDispatches)) {
        if (
          entry &&
          typeof entry === "object" &&
          (entry.status === "in_flight" || entry.status === "sent") &&
          typeof entry.timestampMs === "number" &&
          Number.isFinite(entry.timestampMs) &&
          typeof entry.shareId === "string"
        ) {
          emailDispatches[key] = entry;
        }
      }
    }

    return { ipRequests, emailDispatches };
  } catch (error) {
    const code = (error as NodeJS.ErrnoException)?.code;
    if (code === "ENOENT") {
      return { ipRequests: {}, emailDispatches: {} };
    }
    return { ipRequests: {}, emailDispatches: {} };
  }
}

async function writeStateAtomic(
  statePath: string,
  state: ReportGuardState,
): Promise<void> {
  await fs.mkdir(path.dirname(statePath), { recursive: true });
  const tempPath = `${statePath}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(state), "utf8");
  await fs.rename(tempPath, statePath);
}

function pruneDispatches(
  entries: Record<string, EmailDispatchEntry>,
  nowMs: number,
): Record<string, EmailDispatchEntry> {
  const cleaned: Record<string, EmailDispatchEntry> = {};
  for (const [key, entry] of Object.entries(entries)) {
    const maxAge =
      entry.status === "sent"
        ? EMAIL_DEDUP_WINDOW_MS
        : EMAIL_INFLIGHT_TIMEOUT_MS;
    if (nowMs - entry.timestampMs < maxAge) {
      cleaned[key] = entry;
    }
  }
  return cleaned;
}

/**
 * Computes a deterministic hash representing one recipient + report configuration
 * so repeated submissions do not dispatch duplicate transactional emails.
 */
export function buildEmailDedupKey(input: {
  email: string;
  workloads: unknown;
  simpleRoutingPercentage: number;
  committedCapacityEnabled: boolean;
}): string {
  const serialized = JSON.stringify({
    email: input.email.trim().toLowerCase(),
    workloads: input.workloads,
    simpleRoutingPercentage: input.simpleRoutingPercentage,
    committedCapacityEnabled: input.committedCapacityEnabled,
  });
  return createHash("sha256").update(serialized).digest("hex");
}

/**
 * Enforces a persistent, concurrency-safe IP rate limit for report creation.
 */
export async function reserveReportRateLimit(params: {
  clientIp: string;
  nowMs?: number;
  statePath?: string;
}): Promise<ReportRateLimitResult> {
  const nowMs = params.nowMs ?? Date.now();
  const statePath = params.statePath ?? getDefaultReportsGuardPath();
  const lockPath = `${statePath}.lock`;
  const clientIp = params.clientIp || "unknown";

  if (!params.statePath) {
    try {
      const result = await dbRateLimit(clientIp, "report", MAX_REPORT_REQUESTS_PER_IP, REPORT_RATE_LIMIT_WINDOW_MS / 1000);
      return result.allowed ? { allowed: true } : { allowed: false, reason: "rate_limit", retryAfterSeconds: result.retry_after_seconds };
    } catch {
      return { allowed: false, reason: "storage_error" };
    }
  }

  try {
    await acquireLock(lockPath);
    try {
      const state = await readState(statePath);
      const windowStart = nowMs - REPORT_RATE_LIMIT_WINDOW_MS;

      const cleanedIps: Record<string, number[]> = {};
      for (const [ip, timestamps] of Object.entries(state.ipRequests)) {
        const recent = timestamps.filter((ts) => ts > windowStart);
        if (recent.length > 0) {
          cleanedIps[ip] = recent;
        }
      }

      const callerTimestamps = cleanedIps[clientIp] ?? [];
      if (callerTimestamps.length >= MAX_REPORT_REQUESTS_PER_IP) {
        const oldest = callerTimestamps[0] ?? nowMs;
        const retryAfterSeconds = Math.max(
          1,
          Math.ceil((oldest + REPORT_RATE_LIMIT_WINDOW_MS - nowMs) / 1000),
        );
        return {
          allowed: false,
          reason: "rate_limit",
          retryAfterSeconds,
        };
      }

      cleanedIps[clientIp] = [...callerTimestamps, nowMs];
      await writeStateAtomic(statePath, {
        ipRequests: cleanedIps,
        emailDispatches: pruneDispatches(state.emailDispatches, nowMs),
      });

      return { allowed: true };
    } finally {
      await releaseLock(lockPath);
    }
  } catch {
    return {
      allowed: false,
      reason: "storage_error",
    };
  }
}

/**
 * Reserves an exclusive email dispatch slot for a report configuration hash to
 * prevent duplicate emails on concurrent or repeated submissions.
 */
export async function reserveEmailDispatch(params: {
  dedupKey: string;
  shareId: string;
  nowMs?: number;
  statePath?: string;
}): Promise<ReserveEmailDispatchResult> {
  if (!params.statePath) {
    try {
      const kind = params.dedupKey.split(":", 1)[0] ?? "request";
      const response = await dbReserveDedup(params.dedupKey, kind);
      return response.allowed ? { allowed: true } : { allowed: false, reason: "duplicate_submission", existingShareId: response.existing_id ?? undefined };
    } catch {
      return { allowed: false, reason: "storage_error" };
    }
  }
  const nowMs = params.nowMs ?? Date.now();
  const statePath = params.statePath ?? getDefaultReportsGuardPath();
  const lockPath = `${statePath}.lock`;

  try {
    await acquireLock(lockPath);
    try {
      const state = await readState(statePath);
      const cleanedDispatches = pruneDispatches(state.emailDispatches, nowMs);
      const existing = cleanedDispatches[params.dedupKey];

      if (existing) {
        return {
          allowed: false,
          reason: "duplicate_submission",
          existingShareId: existing.shareId,
        };
      }

      cleanedDispatches[params.dedupKey] = {
        status: "in_flight",
        timestampMs: nowMs,
        shareId: params.shareId,
      };

      await writeStateAtomic(statePath, {
        ipRequests: state.ipRequests,
        emailDispatches: cleanedDispatches,
      });

      return { allowed: true };
    } finally {
      await releaseLock(lockPath);
    }
  } catch {
    return {
      allowed: false,
      reason: "storage_error",
    };
  }
}

/**
 * Records final email dispatch status so successful sends stay deduplicated
 * while failed sends release the lock for safe retries.
 */
export async function completeEmailDispatch(params: {
  dedupKey: string;
  sent: boolean;
  shareId: string;
  nowMs?: number;
  statePath?: string;
}): Promise<void> {
  if (!params.statePath) {
    await dbCompleteDedup(params.dedupKey, params.sent, params.shareId).catch(() => undefined);
    return;
  }
  const nowMs = params.nowMs ?? Date.now();
  const statePath = params.statePath ?? getDefaultReportsGuardPath();
  const lockPath = `${statePath}.lock`;

  try {
    await acquireLock(lockPath);
    try {
      const state = await readState(statePath);
      const cleanedDispatches = pruneDispatches(state.emailDispatches, nowMs);

      if (params.sent) {
        cleanedDispatches[params.dedupKey] = {
          status: "sent",
          timestampMs: nowMs,
          shareId: params.shareId,
        };
      } else {
        delete cleanedDispatches[params.dedupKey];
      }

      await writeStateAtomic(statePath, {
        ipRequests: state.ipRequests,
        emailDispatches: cleanedDispatches,
      });
    } finally {
      await releaseLock(lockPath);
    }
  } catch {
    // Best-effort completion update
  }
}
