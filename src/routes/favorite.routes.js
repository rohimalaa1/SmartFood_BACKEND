import { Router } from "express";
import { addFavorite, removeFavorite, getFavorites } from "../controllers/favorite.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";

const router = Router();
router.use(authMiddleware);
router.post("/", addFavorite);
router.delete("/:mealId", removeFavorite);
router.get("/", getFavorites);

export default router;