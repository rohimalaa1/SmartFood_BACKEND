import { Router } from "express";
import { getAllMeals, getSurplusMeals, getMealById } from "../controllers/meal.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";

const router = Router();
router.use(authMiddleware);

router.get("/", getAllMeals);
router.get("/surplus", getSurplusMeals);
router.get("/:id", getMealById); // <-- أضف هذا السطر

export default router;