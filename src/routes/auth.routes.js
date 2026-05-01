// import { Router } from "express";
// import { signup, verifyOtp, signin } from "../controllers/auth.controller.js";
// import { validateSignup } from "../middleware/validation.middleware.js";
// import { authMiddleware } from "../middleware/auth.middleware.js";

// const router = Router();

// // ✅ بدون auth - public routes
// router.post("/signup", validateSignup, signup);
// router.post("/verify-otp", verifyOtp);
// router.post("/signin", signin);

// export default router;
import { Router } from "express";
import { signup, verifyOtp, signin } from "../controllers/auth.controller.js";

const router = Router();
router.post("/signup", signup);
router.post("/verify-otp", verifyOtp);
router.post("/signin", signin);

export default router;