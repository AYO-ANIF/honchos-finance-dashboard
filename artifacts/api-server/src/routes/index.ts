import { Router, type IRouter } from "express";
import healthRouter from "./health";
import incomeRouter from "./income";
import expensesRouter from "./expenses";
import supplementaryRouter from "./supplementary";
import savingsRouter from "./savings";
import summaryRouter from "./summary";

const router: IRouter = Router();

router.use(healthRouter);
router.use(incomeRouter);
router.use(expensesRouter);
router.use(supplementaryRouter);
router.use(savingsRouter);
router.use(summaryRouter);

export default router;
