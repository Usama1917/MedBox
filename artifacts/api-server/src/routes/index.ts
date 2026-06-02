import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import usersRouter from "./users";
import productsRouter from "./products";
import inventoryRouter from "./inventory";
import customersRouter from "./customers";
import ordersRouter from "./orders";
import purchasesRouter from "./purchases";
import manufacturingRouter from "./manufacturing";
import expensesRouter from "./expenses";
import paymentsRouter from "./payments";
import shippingRouter from "./shipping";
import shippingSettlementsRouter from "./shipping-settlements";
import reportsRouter from "./reports";
import settingsRouter from "./settings";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(usersRouter);
router.use(productsRouter);
router.use(inventoryRouter);
router.use(customersRouter);
router.use(ordersRouter);
router.use(purchasesRouter);
router.use(manufacturingRouter);
router.use(expensesRouter);
router.use(paymentsRouter);
router.use(shippingRouter);
router.use(shippingSettlementsRouter);
router.use(reportsRouter);
router.use(settingsRouter);

export default router;
