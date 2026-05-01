import { body, validationResult } from "express-validator";

export const validateSignup = [
  body("name").notEmpty().withMessage("Name required"),
  body("email").isEmail().normalizeEmail().withMessage("Valid email required"),
  body("phone").notEmpty().withMessage("Phone required"),
  body("password").isLength({ min: 6 }).withMessage("Password min 6 chars"),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    next();
  }
];