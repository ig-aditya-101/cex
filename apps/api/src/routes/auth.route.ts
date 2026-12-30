import { Router } from "express";
import { onRamp, Signin, Signup } from "../controllers/auth.controller";
import { authmiddleware } from "../middlewares/auth.middleware";

const router = Router();
router.post("/signup", Signup);
router.post("/signin", Signin);
router.post("/deposit", authmiddleware, onRamp);
export default router;
