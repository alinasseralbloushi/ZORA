import { Router, type IRouter } from "express";
import { AnalyzeExchangeBody, AnalyzeExchangeResponse } from "@workspace/api-zod";
import { analyzeExchange, ExchangeAnalysisError } from "../lib/exchange-analysis";
import { acquireFreeAiSlot } from "../lib/ai-usage";

const router: IRouter = Router();
router.post("/exchange-analysis", async (req, res): Promise<void> => {
  res.setHeader("Cache-Control", "no-store");
  const ar = req.body?.language !== "en";
  const input = AnalyzeExchangeBody.safeParse(req.body);
  if (!input.success || !Number.isFinite(input.data.amount)) {
    res.status(400).json({ error: ar ? "أدخل مبلغاً أكبر من صفر وحتى 100 مليون، واختر KWD أو USD." : "Enter an amount above zero and up to 100 million, and choose KWD or USD." });
    return;
  }
  const slot = acquireFreeAiSlot();
  if ("retryAfter" in slot) {
    res.setHeader("Retry-After", String(slot.retryAfter));
    res.status(429).json({ error: ar ? "الذكاء الاصطناعي المجاني مشغول حالياً. حاول بعد قليل." : "The free AI service is busy. Please try again later." });
    return;
  }
  try {
    res.json(AnalyzeExchangeResponse.parse(await analyzeExchange(input.data)));
  } catch (error) {
    const status = error instanceof ExchangeAnalysisError ? error.status : 503;
    const kind = error instanceof ExchangeAnalysisError ? error.kind : "ai";
    req.log.warn({ status, kind }, "Currency analysis unavailable");
    if (status === 429) res.setHeader("Retry-After", "60");
    const message = kind === "currency"
      ? ar ? "ما قدرنا نجيب سعر الصرف من المصدر. ما راح نستخدم سعراً تقديرياً. حاول بعد دقيقة." : "We couldn't get the exchange rate from the source. No estimated rate will be used. Please try again in a minute."
      : kind === "limit"
      ? ar ? "وصلنا حد OpenRouter المجاني مؤقتاً. حاول لاحقاً؛ لن نستخدم خدمة مدفوعة." : "OpenRouter's free limit was reached. Try later; no paid fallback will be used."
      : kind === "invalid"
      ? ar ? "ما قدرنا نتحقق من شرح الذكاء الاصطناعي. حاول مرة ثانية." : "We couldn't verify the AI explanation. Please try again."
      : ar ? "تعذّر تحليل سعر الصرف حالياً. تحقق من اتصالك وحاول مجدداً." : "AI currency analysis is temporarily unavailable. Check your connection and try again.";
    res.status(status).json({ error: message });
  } finally {
    slot.release();
  }
});
export default router;
