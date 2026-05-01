import { Router } from "express";
import { authMiddleware } from "../middleware/auth.middleware.js";
import { createCheckoutSession, confirmPayment, handleStripeWebhook } from "../controllers/payment.controller.js";

const router = Router();

// ويب هوك (لازم يكون قبل express.json() عشان يقرأ raw body)
router.post("/webhook", express.raw({ type: "application/json" }), handleStripeWebhook);

// Routes العادية (تتطلب مصادقة)
router.post("/create-checkout-session", authMiddleware, createCheckoutSession);
router.post("/confirm-payment", authMiddleware, confirmPayment);

export default router;