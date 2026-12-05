import { GetExchangeRateResponse, type ExchangeRate } from "@workspace/api-zod";

const RATE_URL = "https://api.frankfurter.dev/v2/rate/KWD/USD";
const CACHE_MS = 60 * 60 * 1000;

export function createExchangeRateService(fetcher: typeof fetch = fetch, now = Date.now) {
  let cached: { value: ExchangeRate; expires: number } | undefined;
  let pending: Promise<ExchangeRate> | undefined;
  let failedUntil = 0;
  return async function getRate(): Promise<ExchangeRate> {
    if (cached && now() < cached.expires) return cached.value;
    if (pending) return pending;
    if (now() < failedUntil) throw new Error("Exchange rate temporarily unavailable");
    pending = (async () => {
      try {
        const response = await fetcher(RATE_URL, { signal: AbortSignal.timeout(8000), headers: { Accept: "application/json" } });
        if (!response.ok) { await response.body?.cancel(); throw new Error("Exchange provider unavailable"); }
        const raw = await response.json();
        const value = GetExchangeRateResponse.parse({ ...(raw as object), source: "Frankfurter" });
        if (!Number.isFinite(value.rate) || value.rate <= 0 || !Number.isFinite(Date.parse(`${value.date}T00:00:00Z`))) {
          throw new Error("Invalid exchange rate");
        }
        cached = { value, expires: now() + CACHE_MS };
        return value;
      } catch {
        failedUntil = now() + 60000;
        throw new Error("Exchange rate temporarily unavailable");
      } finally {
        pending = undefined;
      }
    })();
    return pending;
  };
}

export const getExchangeRate = createExchangeRateService();
