import { Router, type IRouter } from "express";
import { SendChatMessageBody, SendChatMessageResponse } from "@workspace/api-zod";
import { askShoppingAssistant, AssistantError } from "../lib/shopping-assistant";
import { acquireFreeAiSlot } from "../lib/ai-usage";

const router: IRouter = Router();

router.post("/chat", async (req, res): Promise<void> => {
  res.setHeader("Cache-Control", "no-store");
  const parsed = SendChatMessageBody.safeParse(req.body);
  const ar = req.body?.language !== "en";
  if (!parsed.success || parsed.data.messages.at(-1)?.role !== "user" ||
      parsed.data.messages.some(message => !message.content.trim())) {
    res.status(400).json({ error: ar ? "اكتب سؤالاً واضحاً لا يتجاوز ٢٠٠٠ حرف." : "Please send a question of up to 2,000 characters." });
    return;
  }
  const slot = acquireFreeAiSlot();
  if ("retryAfter" in slot) {
    res.setHeader("Retry-After", String(slot.retryAfter));
    res.status(429).json({ error: ar ? "المساعد وصل حد الاستخدام المجاني أو مشغول حالياً. جرّب لاحقاً، ما راح نستخدم خدمة مدفوعة." : "The free assistant is busy or has reached its usage limit. Please try later. No paid service will be used." });
    return;
  }
  try {
    res.json(SendChatMessageResponse.parse(await askShoppingAssistant(parsed.data)));
  } catch (error) {
    const status = error instanceof AssistantError ? error.status : 503;
    const kind = error instanceof AssistantError ? error.kind : "unexpected";
    req.log.warn({ status, kind }, "Shopping assistant request unavailable");
    if (status === 429) {
      const retryAfter = error instanceof AssistantError ? error.retryAfter : undefined;
      res.setHeader("Retry-After", String(retryAfter ?? 60));
    }
    res.status(status).json({
      error: status === 429
        ? ar ? "وصلنا حد OpenRouter المجاني مؤقتاً. جرّب لاحقاً؛ لن نتحول إلى موديل مدفوع." : "OpenRouter's free usage limit has been reached. Please try later; we will not switch to a paid model."
        : ar ? "المساعد غير متاح مؤقتاً. جرّب مرة ثانية بعد شوي أو تصفح المنتجات." : "The assistant is temporarily unavailable. Try again shortly or browse the catalog.",
    });
  } finally {
    slot.release();
  }
});

export default router;
