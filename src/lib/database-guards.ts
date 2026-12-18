import { createHash, randomUUID } from "node:crypto";
import { createSupabaseServerClient } from "@/lib/supabase-server";

type RpcResult<T> = { data: T | null; error: { code?: string; message?: string } | null };
type RpcClient = { rpc: (name: string, params: Record<string, unknown>) => Promise<RpcResult<unknown>> };

function client(): RpcClient {
  return createSupabaseServerClient() as unknown as RpcClient;
}

export function hashClientIp(ip: string): string {
  return createHash("sha256").update(ip || "unknown").digest("hex");
}

export async function dbRateLimit(ip: string, scope: string, max = 10, windowSeconds = 600, rpcClient?: RpcClient) {
  const response = await (rpcClient ?? client()).rpc("tokenmeter_rate_limit", {
    p_key: `${scope}:${hashClientIp(ip)}`, p_max_requests: max, p_window_seconds: windowSeconds,
  });
  if (response.error) throw new Error("DATABASE_GUARD_UNAVAILABLE");
  const row = Array.isArray(response.data) ? response.data[0] : response.data;
  if (!row || typeof row !== "object") throw new Error("DATABASE_GUARD_UNAVAILABLE");
  return row as { allowed: boolean; retry_after_seconds: number };
}

export async function dbReserveGemini(params: { ip: string; dateKey: string; cost: number; cap: number }, rpcClient?: RpcClient) {
  const response = await (rpcClient ?? client()).rpc("tokenmeter_reserve_gemini", {
    p_ip_key: hashClientIp(params.ip), p_date: params.dateKey,
    p_reserved_usd: params.cost, p_daily_cap_usd: params.cap,
  });
  if (response.error) throw new Error("DATABASE_GUARD_UNAVAILABLE");
  const row = Array.isArray(response.data) ? response.data[0] : response.data;
  if (!row || typeof row !== "object") throw new Error("DATABASE_GUARD_UNAVAILABLE");
  return row as { allowed: boolean; reason: string | null; retry_after_seconds: number | null; reservation_id: string | null };
}

export async function dbReconcileGemini(id: string, actualCost: number) {
  const response = await client().rpc("tokenmeter_reconcile_gemini", {
    p_reservation_id: id, p_actual_usd: actualCost,
  });
  if (response.error) throw new Error("DATABASE_GUARD_UNAVAILABLE");
}

export async function dbReserveDedup(key: string, kind: string) {
  const response = await client().rpc("tokenmeter_reserve_dedup", { p_kind: kind, p_key: key });
  if (response.error) throw new Error("DATABASE_GUARD_UNAVAILABLE");
  const row = Array.isArray(response.data) ? response.data[0] : response.data;
  if (!row || typeof row !== "object") throw new Error("DATABASE_GUARD_UNAVAILABLE");
  return row as { allowed: boolean; existing_id: string | null };
}

export async function dbCompleteDedup(key: string, success: boolean, recordId: string) {
  const response = await client().rpc("tokenmeter_complete_dedup", { p_key: key, p_success: success, p_record_id: recordId });
  if (response.error) throw new Error("DATABASE_GUARD_UNAVAILABLE");
}

export function makeReservationId(): string { return randomUUID(); }
