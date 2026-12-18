import {
  PROVIDERS,
  getDefaultModelId,
  getModelsByProvider,
  type Provider,
} from "@/data/pricing";
import {
  EMPTY_ERRORS,
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
  WORKLOAD_FIELD_KEYS,
  createDefaultWorkload,
  normalizeNumericInput,
  parseNonNegativeNumber,
  parsePercentage,
  type QualityRequirement,
  type TaskType,
  type WorkloadFieldKey,
  type WorkloadInput,
} from "@/lib/calculator";

export const WORKLOADS_STORAGE_KEY = "tokenmeter_workloads_v1";
export const WORKLOADS_EMPTY_FLAG_KEY = "tokenmeter_workloads_empty_v1";

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

interface StoredWorkloadRecord {
  id: string;
  name?: string;
  provider: Provider;
  model: string;
  monthlyRequests: string;
  inputTokens: string;
  outputTokens: string;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  repeatedPrefixPercentage: string;
  batchEligiblePercentage: string;
  unavailableRequestedModel?: string;
  aiInferredFields?: WorkloadFieldKey[];
  missingFields?: WorkloadFieldKey[];
}

interface StoredPayload {
  version: 1;
  workloads: StoredWorkloadRecord[];
}

function getBrowserStorage(): StorageLike | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeProvider(value: unknown): Provider | null {
  if (typeof value !== "string") {
    return null;
  }

  if (value === "Google") {
    return "Google Gemini";
  }

  if ((PROVIDERS as readonly string[]).includes(value)) {
    return value as Provider;
  }

  return null;
}

function isValidTaskType(value: unknown): value is TaskType {
  return (
    typeof value === "string" &&
    (TASK_TYPES as readonly string[]).includes(value)
  );
}

function isValidQualityRequirement(value: unknown): value is QualityRequirement {
  return (
    typeof value === "string" &&
    (QUALITY_REQUIREMENTS as readonly string[]).includes(value)
  );
}

function sanitizeNumberString(value: unknown, fallback: string): string {
  if (typeof value === "string") {
    if (value.trim() === "") {
      return fallback;
    }
    const normalized = normalizeNumericInput(value.trim());
    return parseNonNegativeNumber(normalized) !== null ? normalized : fallback;
  }

  if (typeof value === "number" && Number.isFinite(value) && value >= 0) {
    return String(value);
  }

  return fallback;
}

function sanitizePercentageString(value: unknown): string {
  if (typeof value === "string") {
    const normalized = normalizeNumericInput(value.trim());
    return parsePercentage(normalized) !== null ? normalized : "0";
  }

  if (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 100
  ) {
    return String(value);
  }

  return "0";
}

function sanitizeFieldKeyArray(value: unknown): WorkloadFieldKey[] | undefined {
  if (!Array.isArray(value)) {
    return undefined;
  }
  const allowed = new Set<string>(WORKLOAD_FIELD_KEYS);
  const filtered = value.filter(
    (item): item is WorkloadFieldKey =>
      typeof item === "string" && allowed.has(item),
  );
  return filtered.length > 0 ? filtered : undefined;
}

function sanitizeStoredWorkload(
  rawItem: unknown,
  fallbackId: string,
  usedIds: Set<string>,
): WorkloadInput | null {
  if (!isPlainObject(rawItem)) {
    return null;
  }

  const defaults = createDefaultWorkload(fallbackId);
  const rawId =
    typeof rawItem.id === "string" && rawItem.id.trim() !== ""
      ? rawItem.id.trim()
      : fallbackId;
  const id = usedIds.has(rawId) ? fallbackId : rawId;
  usedIds.add(id);

  const provider = normalizeProvider(rawItem.provider) ?? defaults.provider;

  const unavailableRequestedModel =
    typeof rawItem.unavailableRequestedModel === "string" &&
    rawItem.unavailableRequestedModel.trim() !== ""
      ? rawItem.unavailableRequestedModel.trim()
      : undefined;

  const allowedModelIds = getModelsByProvider(provider).map(
    (entry) => entry.modelId,
  );
  const hasValidModel =
    typeof rawItem.model === "string" && allowedModelIds.includes(rawItem.model);

  const model = hasValidModel
    ? (rawItem.model as string)
    : unavailableRequestedModel
      ? ""
      : getDefaultModelId(provider);

  const taskType = isValidTaskType(rawItem.taskType)
    ? rawItem.taskType
    : defaults.taskType;

  const qualityRequirement = isValidQualityRequirement(
    rawItem.qualityRequirement,
  )
    ? rawItem.qualityRequirement
    : defaults.qualityRequirement;

  const name =
    typeof rawItem.name === "string" && rawItem.name.trim() !== ""
      ? rawItem.name.trim().slice(0, 80)
      : undefined;

  return {
    id,
    ...(name ? { name } : {}),
    provider,
    model,
    monthlyRequests: sanitizeNumberString(rawItem.monthlyRequests, ""),
    inputTokens: sanitizeNumberString(rawItem.inputTokens, ""),
    outputTokens: sanitizeNumberString(rawItem.outputTokens, ""),
    taskType,
    qualityRequirement,
    repeatedPrefixPercentage: sanitizePercentageString(
      rawItem.repeatedPrefixPercentage,
    ),
    batchEligiblePercentage: sanitizePercentageString(
      rawItem.batchEligiblePercentage,
    ),
    errors: { ...EMPTY_ERRORS },
    ...(unavailableRequestedModel && !hasValidModel
      ? { unavailableRequestedModel }
      : {}),
    aiInferredFields: sanitizeFieldKeyArray(rawItem.aiInferredFields),
    missingFields: sanitizeFieldKeyArray(rawItem.missingFields),
  };
}

/**
 * Serializes only non-sensitive workload configuration fields to JSON.
 */
export function serializeWorkloads(workloads: WorkloadInput[]): string {
  const payload: StoredPayload = {
    version: 1,
    workloads: workloads.map((item) => ({
      id: item.id,
      ...(item.name && item.name.trim() !== ""
        ? { name: item.name.trim().slice(0, 80) }
        : {}),
      provider: item.provider,
      model: item.model,
      monthlyRequests: item.monthlyRequests,
      inputTokens: item.inputTokens,
      outputTokens: item.outputTokens,
      taskType: item.taskType,
      qualityRequirement: item.qualityRequirement,
      repeatedPrefixPercentage: item.repeatedPrefixPercentage,
      batchEligiblePercentage: item.batchEligiblePercentage,
      ...(item.unavailableRequestedModel
        ? { unavailableRequestedModel: item.unavailableRequestedModel }
        : {}),
      ...(item.aiInferredFields?.length
        ? { aiInferredFields: item.aiInferredFields }
        : {}),
      ...(item.missingFields?.length
        ? { missingFields: item.missingFields }
        : {}),
    })),
  };

  return JSON.stringify(payload);
}

/**
 * Parses and validates stored JSON safely, returning null for corrupted or empty data.
 */
export function parseStoredWorkloads(raw: string): WorkloadInput[] | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }

  let rawList: unknown;
  if (Array.isArray(parsed)) {
    rawList = parsed;
  } else if (isPlainObject(parsed) && Array.isArray(parsed.workloads)) {
    rawList = parsed.workloads;
  } else {
    return null;
  }

  if (!Array.isArray(rawList) || rawList.length === 0) {
    return null;
  }

  const usedIds = new Set<string>();
  const sanitized: WorkloadInput[] = [];

  for (let i = 0; i < rawList.length; i += 1) {
    const fallbackId = String(i + 1);
    const entry = sanitizeStoredWorkload(rawList[i], fallbackId, usedIds);
    if (entry) {
      sanitized.push(entry);
    }
  }

  return sanitized.length > 0 ? sanitized : null;
}

/**
 * Loads saved workloads from LocalStorage; returns null if missing or invalid.
 */
export function loadWorkloads(
  storage: StorageLike | null = getBrowserStorage(),
): WorkloadInput[] | null {
  if (!storage) {
    return null;
  }

  try {
    const raw = storage.getItem(WORKLOADS_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    return parseStoredWorkloads(raw);
  } catch {
    return null;
  }
}

/**
 * Saves workloads to LocalStorage safely, ignoring storage errors such as quota limits.
 */
export function saveWorkloads(
  workloads: WorkloadInput[],
  storage: StorageLike | null = getBrowserStorage(),
): boolean {
  if (!storage) {
    return false;
  }

  try {
    if (workloads.length === 0) {
      storage.removeItem(WORKLOADS_STORAGE_KEY);
      storage.setItem(WORKLOADS_EMPTY_FLAG_KEY, "1");
    } else {
      storage.removeItem(WORKLOADS_EMPTY_FLAG_KEY);
      storage.setItem(WORKLOADS_STORAGE_KEY, serializeWorkloads(workloads));
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Removes saved workloads from LocalStorage safely.
 */
export function clearWorkloads(
  storage: StorageLike | null = getBrowserStorage(),
): boolean {
  if (!storage) {
    return false;
  }

  try {
    storage.removeItem(WORKLOADS_STORAGE_KEY);
    storage.removeItem(WORKLOADS_EMPTY_FLAG_KEY);
    return true;
  } catch {
    return false;
  }
}

/**
 * Computes the next numeric ID after restoring saved workloads so IDs never collide.
 */
export function getNextWorkloadId(workloads: WorkloadInput[]): number {
  let maxId = Math.max(1, workloads.length);
  for (const item of workloads) {
    const numericId = Number(item.id);
    if (Number.isInteger(numericId) && numericId > maxId) {
      maxId = numericId;
    }
  }
  return maxId + 1;
}

const DEFAULT_WORKLOADS: WorkloadInput[] = [createDefaultWorkload("1")];
let cachedWorkloads: WorkloadInput[] | null = null;
const storeListeners = new Set<() => void>();

function notifyStoreListeners() {
  for (const listener of storeListeners) {
    listener();
  }
}

function handleStorageEvent(event: StorageEvent) {
  if (
    event.key === WORKLOADS_STORAGE_KEY ||
    event.key === WORKLOADS_EMPTY_FLAG_KEY ||
    event.key === null
  ) {
    const storage = getBrowserStorage();
    try {
      if (storage?.getItem(WORKLOADS_EMPTY_FLAG_KEY) === "1") {
        cachedWorkloads = [];
        notifyStoreListeners();
        return;
      }
    } catch {
      // Ignore storage read errors
    }
    cachedWorkloads = loadWorkloads(storage) ?? DEFAULT_WORKLOADS;
    notifyStoreListeners();
  }
}

/**
 * Subscribes a React component to workload store updates and cross-tab storage events.
 */
export function subscribeWorkloads(listener: () => void): () => void {
  const wasEmpty = storeListeners.size === 0;
  storeListeners.add(listener);

  if (wasEmpty && typeof window !== "undefined") {
    window.addEventListener("storage", handleStorageEvent);
  }

  return () => {
    storeListeners.delete(listener);
    if (storeListeners.size === 0 && typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorageEvent);
    }
  };
}

/**
 * Client snapshot for useSyncExternalStore; reads LocalStorage once and caches the result.
 */
export function getWorkloadsSnapshot(): WorkloadInput[] {
  if (cachedWorkloads === null) {
    const storage = getBrowserStorage();
    try {
      if (storage?.getItem(WORKLOADS_EMPTY_FLAG_KEY) === "1") {
        cachedWorkloads = [];
        return cachedWorkloads;
      }
    } catch {
      // Ignore storage read errors
    }
    cachedWorkloads = loadWorkloads() ?? DEFAULT_WORKLOADS;
  }
  return cachedWorkloads;
}

/**
 * Server/hydration snapshot for useSyncExternalStore so SSR and initial HTML always match.
 */
export function getServerWorkloadsSnapshot(): WorkloadInput[] {
  return DEFAULT_WORKLOADS;
}

/**
 * Updates the workload store and persists the latest values to LocalStorage.
 */
export function commitWorkloads(
  updater: (prev: WorkloadInput[]) => WorkloadInput[],
): void {
  const current = getWorkloadsSnapshot();
  const next = updater(current);
  cachedWorkloads = next;
  saveWorkloads(next);
  notifyStoreListeners();
}

/**
 * Clears saved LocalStorage data and resets the store to one default workload.
 */
export function resetWorkloadsStore(): void {
  clearWorkloads();
  cachedWorkloads = [createDefaultWorkload("1")];
  notifyStoreListeners();
}
