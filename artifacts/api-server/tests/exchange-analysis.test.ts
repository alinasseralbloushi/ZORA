import { test } from "node:test";
import assert from "node:assert/strict";
import { AnalyzeExchangeBody } from "@workspace/api-zod";
import { createExchangeAnalyzer, ExchangeAnalysisError } from "../src/lib/exchange-analysis";

const snapshot = { base: "KWD", quote: "USD", rate: 3.2091, date: "2026-12-04", source: "Frankfurter" } as const;
const template = "For {{original}} {{from}}, the reference rate is {{rate}} {{to}} per {{from}}, giving approximately {{converted}} {{to}}. Actual bank fees may differ.";
const response = (explanation = template) => Response.json({ choices: [{ message: { content: JSON.stringify({ explanation }) } }] });

test("currency analysis is grounded in server rates and stays on free OpenRouter", async (suite) => {
  const previous = process.env.zora;
  process.env.zora = "unit-test-placeholder";
  try {
    await suite.test("sends actual snapshot and server calculation, then fills only trusted numeric placeholders", async () => {
      let calls = 0;
      const analyzer = createExchangeAnalyzer(async () => snapshot, async (url, options) => {
        calls++;
        assert.equal(String(url), "https://openrouter.ai/api/v1/chat/completions");
        const body = JSON.parse(String(options?.body));
        assert.equal(body.model, "openrouter/free");
        assert.deepEqual(body.reasoning, { effort: "none", exclude: true });
        assert.ok(body.max_tokens >= 2000);
        assert.deepEqual(body.provider.max_price, { prompt: 0, completion: 0 });
        const data = JSON.parse(body.messages[1].content);
        assert.deepEqual(data.apiResult, snapshot);
        assert.equal(data.verifiedConversion.originalAmount, 100);
        assert.equal(data.verifiedConversion.convertedAmount, 320.91);
        return response();
      });
      const result = await analyzer({ amount: 100, from: "KWD", language: "en" });
      assert.equal(result.convertedAmount, 320.91);
      assert.equal(result.rate, snapshot.rate);
      assert.match(result.explanation, /100 KWD/);
      assert.match(result.explanation, /3\.2091 USD/);
      assert.match(result.explanation, /320\.91 USD/);
      assert.doesNotMatch(result.explanation, /\{\{/);
      assert.equal(calls, 1);
    });
    await suite.test("inverts only the trusted API rate for USD to KWD", async () => {
      const analyzer = createExchangeAnalyzer(async () => snapshot, async () => response());
      const result = await analyzer({ amount: 100, from: "USD", language: "en" });
      assert.equal(result.rate, 1 / snapshot.rate);
      assert.equal(result.convertedAmount, Number((100 / snapshot.rate).toFixed(3)));
      assert.equal(result.from, "USD");
      assert.equal(result.to, "KWD");
    });
    await suite.test("refuses invented numbers, incomplete text, markup, and unknown placeholders", async () => {
      for (const text of [template + " Rate 999.", "Everything looks fine.", template + " {{evil}}", template + " <script>", template + " {{constructor}}"]) {
        const analyzer = createExchangeAnalyzer(async () => snapshot, async () => response(text));
        await assert.rejects(analyzer({ amount: 10, from: "KWD", language: "en" }), error => error instanceof ExchangeAnalysisError && error.status === 502);
      }
    });
    await suite.test("fails closed before calling AI if currency source fails or returns invalid data", async () => {
      let calls = 0;
      const ai: typeof fetch = async () => { calls++; return response(); };
      const unavailable = createExchangeAnalyzer(async () => { throw new Error("private source error"); }, ai);
      await assert.rejects(unavailable({ amount: 10, from: "KWD", language: "en" }), error => error instanceof ExchangeAnalysisError && error.kind === "currency");
      const invalid = createExchangeAnalyzer(async () => ({ ...snapshot, rate: 0 }), ai);
      await assert.rejects(invalid({ amount: 10, from: "KWD", language: "en" }), error => error instanceof ExchangeAnalysisError && error.kind === "currency");
      assert.equal(calls, 0);
    });
    await suite.test("handles rate limits, network failures, and unexpected provider output without fallback", async () => {
      for (const status of [429, 401, 500]) {
        let calls = 0;
        const analyzer = createExchangeAnalyzer(async () => snapshot, async () => { calls++; return new Response("sensitive upstream payload", { status }); });
        await assert.rejects(analyzer({ amount: 10, from: "KWD", language: "en" }), error => error instanceof ExchangeAnalysisError && error.status === (status === 429 ? 429 : 503) && !error.message.includes("sensitive"));
        assert.equal(calls, 1);
      }
      const network = createExchangeAnalyzer(async () => snapshot, async () => { throw new Error("network failure"); });
      await assert.rejects(network({ amount: 10, from: "KWD", language: "en" }), error => error instanceof ExchangeAnalysisError && error.status === 503);
      const malformed = createExchangeAnalyzer(async () => snapshot, async () => Response.json({ choices: [] }));
      await assert.rejects(malformed({ amount: 10, from: "KWD", language: "en" }), error => error instanceof ExchangeAnalysisError && error.status === 502);
    });
  } finally {
    if (previous === undefined) delete process.env.zora;
    else process.env.zora = previous;
  }
});

test("currency analysis input rejects unsupported currencies and invalid amounts", () => {
  for (const amount of [0, -1, NaN, Infinity, 100000001]) {
    assert.equal(AnalyzeExchangeBody.safeParse({ amount, from: "KWD", language: "en" }).success, false);
  }
  assert.equal(AnalyzeExchangeBody.safeParse({ amount: 100, from: "EUR", language: "en" }).success, false);
});
