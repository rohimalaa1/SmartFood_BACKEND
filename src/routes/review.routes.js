import { Router } from "express";
import { authMiddleware, adminMiddleware } from "../middleware/auth.middleware.js";
import { 
  addReview, 
  getMealReviews, 
  getAllReviews, 
  deleteReview,
  updateReviewStatus,
  addRestaurantReview,
  getRestaurantReviews
} from "../controllers/review.controller.js";

const router = Router();

// تقييمات الوجبات
router.post("/", authMiddleware, addReview);
router.get("/meal/:mealId", getMealReviews);

// تقييمات المطعم
router.post("/restaurant", authMiddleware, addRestaurantReview);
router.get("/restaurant", getRestaurantReviews);

// للأدمن
router.get("/admin", authMiddleware, adminMiddleware, getAllReviews);
router.delete("/admin/:id", authMiddleware, adminMiddleware, deleteReview);
router.put("/admin/:id", authMiddleware, adminMiddleware, updateReviewStatus);

export default router;