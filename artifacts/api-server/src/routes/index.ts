import { Router, type IRouter } from "express";
import healthRouter from "./health";
import subscriptionsRouter from "./subscriptions";
import aiRouter from "./ai";
import analyticsRouter from "./analytics";
import authRouter from "./auth";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/subscriptions", subscriptionsRouter);
router.use("/ai", aiRouter);
router.use("/analytics", analyticsRouter);
router.use("/auth", authRouter);

export default router;
