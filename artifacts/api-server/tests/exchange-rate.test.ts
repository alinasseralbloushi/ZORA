import { test } from "node:test";
import assert from "node:assert/strict";
import { createExchangeRateService } from "../src/lib/exchange-rate";

test("fetches KWD to USD and caches concurrent callers", async () => {
  let calls = 0;
  let now = 0;
  const service = createExchangeRateService(async (url) => {
    calls++;
    assert.equal(String(url), "https://api.frankfurter.dev/v2/rate/KWD/USD");
    return Response.json({ base: "KWD", quote: "USD", rate: 3.2091, date: "2026-12-04" });
  }, () => now);
  const [first, second] = await Promise.all([service(), service()]);
  assert.deepEqual(first, second);
  assert.equal(first.source, "Frankfurter");
  assert.equal(calls, 1);
  await service();
  assert.equal(calls, 1);
  now = 3600001;
  await service();
  assert.equal(calls, 2);
});

test("rejects invalid, reversed and unavailable rates instead of inventing one", async () => {
  for (const body of [
    { base: "KWD", quote: "USD", rate: 0, date: "2026-12-04" },
    { base: "USD", quote: "KWD", rate: 0.31, date: "2026-12-04" },
    { base: "KWD", quote: "USD", rate: 3.2, date: "invalid" },
  ]) {
    let calls = 0;
    const service = createExchangeRateService(async () => { calls++; return Response.json(body); });
    await assert.rejects(service(), /temporarily unavailable/);
    await assert.rejects(service(), /temporarily unavailable/);
    assert.equal(calls, 1, "failed calls must be cached briefly");
  }
  const unavailable = createExchangeRateService(async () => new Response("", { status: 503 }));
  await assert.rejects(unavailable(), /temporarily unavailable/);
});
