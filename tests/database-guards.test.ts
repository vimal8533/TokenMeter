import assert from "node:assert/strict";
import test from "node:test";
import { dbRateLimit, dbReserveGemini, hashClientIp } from "@/lib/database-guards";

test("Gemini budget requests use the atomic database reservation RPC and hashed IP", async () => {
  let called = false;
  const fake = { rpc: async (name: string, args: Record<string, unknown>) => {
    called = true;
    assert.equal(name, "tokenmeter_reserve_gemini");
    assert.equal(args.p_ip_key, hashClientIp("198.51.100.7"));
    assert.equal(args.p_daily_cap_usd, 5);
    return { data: { allowed: true, reason: null, retry_after_seconds: null, reservation_id: "r-1" }, error: null };
  } };
  const result = await dbReserveGemini({ ip: "198.51.100.7", dateKey: "2026-12-18", cost: 0.02, cap: 5 }, fake);
  assert.equal(called, true);
  assert.equal(result.allowed, true);
  assert.equal(result.reservation_id, "r-1");
});

test("database rate limit errors fail closed", async () => {
  const fake = { rpc: async () => ({ data: null, error: { code: "PGRST202" } }) };
  await assert.rejects(dbRateLimit("198.51.100.7", "report", 10, 600, fake), /DATABASE_GUARD_UNAVAILABLE/);
});
