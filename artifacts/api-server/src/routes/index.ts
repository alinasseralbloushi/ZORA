import { Router, type IRouter } from "express";
import healthRouter from "./health";
import chatRouter from "./chat";
import exchangeRateRouter from "./exchange-rate";

const router: IRouter = Router();

router.use(healthRouter);
router.use(chatRouter);
router.use(exchangeRateRouter);

export default router;
