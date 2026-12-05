import { Router, type IRouter } from "express";
import { GetExchangeRateResponse } from "@workspace/api-zod";
import { getExchangeRate } from "../lib/exchange-rate";

const router: IRouter = Router();
router.get("/exchange-rate", async (req, res): Promise<void> => {
  try {
    res.setHeader("Cache-Control", "public, max-age=300");
    res.json(GetExchangeRateResponse.parse(await getExchangeRate()));
  } catch {
    req.log.warn("Exchange rate unavailable");
    res.setHeader("Cache-Control", "no-store");
    res.status(503).json({ error: "Exchange rate temporarily unavailable" });
  }
});
export default router;
