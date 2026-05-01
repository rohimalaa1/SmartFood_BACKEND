import { Router } from "express";
import { 
  createOrder, 
  createBatchOrder, 
  getUserOrders, 
  getOrderStatus, 
  updateOrderPayment 
} from "../controllers/order.controller.js";
import { authMiddleware, adminMiddleware } from "../middleware/auth.middleware.js";

const router = Router();
router.use(authMiddleware);

router.post("/", createOrder);
router.post("/batch", createBatchOrder);
router.get("/", getUserOrders);
router.get("/:orderId/status", getOrderStatus);
router.put("/:orderId/payment", adminMiddleware, updateOrderPayment);

export default router;