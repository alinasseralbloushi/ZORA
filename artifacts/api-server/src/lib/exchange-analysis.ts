import {
  AnalyzeExchangeResponse, GetExchangeRateResponse,
  type ExchangeAnalysisInput, type ExchangeRate,
} from "@workspace/api-zod";
import { getExchangeRate } from "./exchange-rate";

export class ExchangeAnalysisError extends Error {
  constructor(public status: 429 | 502 | 503, public kind: "currency" | "ai" | "limit" | "invalid") {
    super(kind);
  }
}

export function createExchangeAnalyzer(
  getRate: () => Promise<ExchangeRate> = getExchangeRate,
  fetcher: typeof fetch = fetch,
) {
  return async (input: ExchangeAnalysisInput) => {
    let snapshot: ExchangeRate;
    try {
      snapshot = GetExchangeRateResponse.parse(await getRate());
      if (!Number.isFinite(snapshot.rate) || snapshot.rate <= 0) throw new Error("Invalid rate");
    } catch {
      throw new ExchangeAnalysisError(503, "currency");
    }
    const to = input.from === "KWD" ? "USD" : "KWD";
    const rate = input.from === snapshot.base ? snapshot.rate : 1 / snapshot.rate;
    const digits = to === "KWD" ? 3 : 2;
    const convertedAmount = Number((input.amount * rate).toFixed(digits));
    const trusted = {
      originalAmount: input.amount, from: input.from, to, rate, convertedAmount,
      date: snapshot.date, source: snapshot.source,
    };
    const key = process.env.zora;
    if (!key) throw new ExchangeAnalysisError(503, "ai");
    let response: Response;
    try {
      response = await fetcher("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "X-Title": "ZORA Currency Analysis" },
        body: JSON.stringify({
          model: "openrouter/free",
          provider: { max_price: { prompt: 0, completion: 0 } },
          // Keep short explanations from being exhausted by a reasoning-only response.
          reasoning: { effort: "none", exclude: true },
          max_tokens: 2200,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: `You explain verified currency conversions in ${input.language === "ar" ? "friendly, simple Kuwaiti Arabic" : "simple, friendly English"}.
Use ONLY the supplied Frankfurter API snapshot and server calculation. Explain what the rate means and how multiplying the original amount produces the converted amount.
Never invent rates, fees, forecasts, trends, or a live market guarantee. A reference rate is not a bank's final offer.
Return ONLY JSON {"explanation":"..."} with one short, user-friendly paragraph.
For EVERY number or currency code use these exact placeholders, not literal digits or codes:
{{original}}, {{from}}, {{rate}}, {{to}}, {{converted}}, {{date}}.
Include {{original}}, {{from}}, {{rate}}, {{to}}, and {{converted}} at least once each.
Use the placeholders in context, e.g. "For {{original}} {{from}}, the reference rate is {{rate}} {{to}} per {{from}}, so you would receive approximately {{converted}} {{to}}. Actual bank fees can differ."
The server substitutes verified values. Do not include any literal digits, other placeholders, HTML, URLs, or markdown. Do not claim to complete an exchange.` },
            { role: "user", content: JSON.stringify({ task: "Explain this actual conversion, not a hypothetical rate", apiResult: snapshot, verifiedConversion: trusted }) },
          ],
        }),
        signal: AbortSignal.timeout(45000),
      });
    } catch {
      throw new ExchangeAnalysisError(503, "ai");
    }
    if (!response.ok) {
      await response.body?.cancel();
      throw new ExchangeAnalysisError(response.status === 429 ? 429 : 503, response.status === 429 ? "limit" : "ai");
    }
    try {
      const payload = await response.json() as { choices?: { message?: { content?: unknown } }[] };
      const content = payload?.choices?.[0]?.message?.content;
      if (typeof content !== "string") throw new Error("No answer");
      const answer = JSON.parse(content.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim());
      const template = answer.explanation;
      if (typeof template !== "string" || !template.trim() || template.length > 1500 ||
          /[0-9\u0660-\u0669\u06f0-\u06f9<>]|https?:/i.test(template)) throw new Error("Ungrounded answer");
      const values: Record<string, string> = {
        original: String(input.amount),
        from: input.from, to, rate: String(Number(rate.toPrecision(8))), converted: convertedAmount.toFixed(digits), date: snapshot.date,
      };
      for (const field of ["original", "from", "rate", "to", "converted"]) {
        if (!template.includes(`{{${field}}}`)) throw new Error("Incomplete answer");
      }
      const explanation = template.replace(/\{\{(\w+)\}\}/g, (_match: string, name: string) => {
        if (!Object.hasOwn(values, name)) throw new Error("Unknown value");
        return values[name];
      });
      if (/[{}]/.test(explanation)) throw new Error("Invalid template");
      return AnalyzeExchangeResponse.parse({ ...trusted, explanation });
    } catch {
      throw new ExchangeAnalysisError(502, "invalid");
    }
  };
}

export const analyzeExchange = createExchangeAnalyzer();
