import { Router, type IRouter } from "express";
import { SendChatMessageBody, SendChatMessageResponse } from "@workspace/api-zod";
import { askShoppingAssistant, AssistantError } from "../lib/shopping-assistant";

const router: IRouter = Router();
// Conservative in-memory caps protect the free quota. Provider limits still apply across restarts/replicas.
let day = "";
let dailyRequests = 0;
let minuteStart = 0;
let minuteRequests = 0;
let active = 0;

router.post("/chat", async (req, res): Promise<void> => {
  res.setHeader("Cache-Control", "no-store");
  const parsed = SendChatMessageBody.safeParse(req.body);
  const ar = req.body?.language !== "en";
  if (!parsed.success || parsed.data.messages.at(-1)?.role !== "user" ||
      parsed.data.messages.some(message => !message.content.trim())) {
    res.status(400).json({ error: ar ? "اكتب سؤالاً واضحاً لا يتجاوز ٢٠٠٠ حرف." : "Please send a question of up to 2,000 characters." });
    return;
  }
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) { day = today; dailyRequests = 0; }
  if (Date.now() - minuteStart >= 60000) { minuteStart = Date.now(); minuteRequests = 0; }
  if (dailyRequests >= 45 || minuteRequests >= 15 || active >= 2) {
    res.setHeader("Retry-After", dailyRequests >= 45 ? String(Math.ceil((Date.parse(`${today}T00:00:00Z`) + 86400000 - Date.now()) / 1000)) : "60");
    res.status(429).json({ error: ar ? "المساعد وصل حد الاستخدام المجاني أو مشغول حالياً. جرّب لاحقاً، ما راح نستخدم خدمة مدفوعة." : "The free assistant is busy or has reached its usage limit. Please try later. No paid service will be used." });
    return;
  }
  dailyRequests++;
  minuteRequests++;
  active++;
  try {
    res.json(SendChatMessageResponse.parse(await askShoppingAssistant(parsed.data)));
  } catch (error) {
    const status = error instanceof AssistantError ? error.status : 503;
    req.log.warn({ status }, "Shopping assistant request unavailable");
    if (status === 429) res.setHeader("Retry-After", "60");
    res.status(status).json({
      error: status === 429
        ? ar ? "وصلنا حد OpenRouter المجاني مؤقتاً. جرّب لاحقاً؛ لن نتحول إلى موديل مدفوع." : "OpenRouter's free usage limit has been reached. Please try later; we will not switch to a paid model."
        : ar ? "المساعد غير متاح مؤقتاً. جرّب مرة ثانية بعد شوي أو تصفح المنتجات." : "The assistant is temporarily unavailable. Try again shortly or browse the catalog.",
    });
  } finally {
    active--;
  }
});

export default router;
