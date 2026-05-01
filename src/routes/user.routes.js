import { Router } from "express";
import { getProfile, getPointsHistory } from "../controllers/user.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";

const router = Router();
router.use(authMiddleware);
router.get("/profile", getProfile);
router.get("/points-history", getPointsHistory);

export default router;