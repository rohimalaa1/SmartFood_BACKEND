import { Router } from "express";
import { getStats, addSurplusMeal, updateSurplusQuantity, deleteSurplusMeal, getAllSurplusForAdmin, getAllOrders, updateOrderStatus } from "../controllers/admin.controller.js";
import { authMiddleware, adminMiddleware } from "../middleware/auth.middleware.js";
const router = Router();
router.use(authMiddleware, adminMiddleware);
router.get("/stats", getStats);
router.get("/surplus", getAllSurplusForAdmin);
router.post("/surplus", addSurplusMeal);
router.put("/surplus", updateSurplusQuantity);
router.delete("/surplus/:surplusId", deleteSurplusMeal);
router.get("/orders", getAllOrders);
router.put("/orders/status", updateOrderStatus);
import { upload } from '../utils/upload.js';
import { addMeal } from '../controllers/admin.controller.js';

// ... routes الأخرى
router.post('/meal', upload.single('image'), addMeal);
export default router;