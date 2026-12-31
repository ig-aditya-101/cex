import { Router } from "express";
import { authmiddleware } from "../middlewares/auth.middleware";
import { placeOrder } from "../controllers/orders.controller";

const router = Router();
router.post("/", authmiddleware, placeOrder);

export default router;
