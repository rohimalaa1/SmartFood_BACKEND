// import bcrypt from "bcrypt";
// import { usermodel } from "../models/user.model.js";
// import { customAlphabet } from "nanoid";
// import { sendEmail } from "../utils/sendemail.js";
// import jwt from "jsonwebtoken";

// export const signup = async (req, res) => {
//   const { name, email, phone, password } = req.body;
//   try {
//     const existing = await usermodel.findOne({ $or: [{ email }, { phone }] });
//     if (existing) return res.status(400).json({ message: "Email or phone already exists" });
//     const otp = customAlphabet("0123456789", 5)();
//     const passwordHash = await bcrypt.hash(password, 8);
//     const emailContent = `<div><h2>مرحباً ${name}</h2><p>رمز التحقق: <strong>${otp}</strong></p><p>صالح 10 دقائق</p></div>`;
//     const isSent = await sendEmail(email, "تفعيل حساب SmartFood", emailContent);
//     if (!isSent) return res.status(500).json({ message: "Failed to send OTP" });
//     await usermodel.create({
//       name, email, phone, password: passwordHash,
//       otp, otpExpires: new Date(Date.now() + 10 * 60 * 1000), isVerified: false
//     });
//     res.status(201).json({ message: "OTP sent to email" });
//   } catch (error) {
//     console.error(error);
//     res.status(500).json({ message: "Internal server error" });
//   }
// };

// export const verifyOtp = async (req, res) => {
//   const { email, otp } = req.body;
//   try {
//     const user = await usermodel.findOne({ email, otp, otpExpires: { $gt: new Date() } });
//     if (!user) return res.status(400).json({ message: "Invalid or expired OTP" });
//     user.isVerified = true;
//     user.otp = null;
//     user.otpExpires = null;
//     await user.save();
//     res.json({ message: "Account verified" });
//   } catch (error) {
//     res.status(500).json({ message: "Internal server error" });
//   }
// };

// export const signin = async (req, res) => {
//   const { identifier, password } = req.body;
//   try {
//     const user = await usermodel.findOne({ $or: [{ email: identifier }, { phone: identifier }], isVerified: true });
//     if (!user) return res.status(401).json({ message: "Invalid credentials" });
//     const match = await bcrypt.compare(password, user.password);
//     if (!match) return res.status(401).json({ message: "Invalid credentials" });
//     const token = jwt.sign({ userId: user._id, isAdmin: user.isAdmin }, process.env.JWT_SECRET, { expiresIn: "1h" });
//     const { password: _, otp: __, ...userData } = user._doc;
//     res.json({ token, user: userData });
//   } catch (error) {
//     res.status(500).json({ message: "Internal server error" });
//   }
// };


import bcrypt from "bcrypt";
import { usermodel } from "../models/user.model.js";
import { customAlphabet } from "nanoid";
import { sendEmail } from "../utils/sendemail.js";
import jwt from "jsonwebtoken";
import toast from "react-hot-toast";

// تسجيل مستخدم جديد وإرسال OTP
export const signup = async (req, res) => {
  const { name, email, phone, password } = req.body;
  console.log(req.body);
  try {
    // التحقق من عدم وجود البريد أو الهاتف مسبقاً
    const existingUser = await usermodel.findOne({ $or: [{ email }, { phone }] });
    if (existingUser) {
      return res.status(400).json({ message: "Email or phone already exists" });
    }

    const otp = customAlphabet("0123456789", 5)();
    const passwordHash = await bcrypt.hash(password, 8);
    const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 دقائق

    const emailContent = `
      <div style="text-align:center; border:1px solid #eee; padding:20px">
        <h2>مرحباً ${name}</h2>
        <p>رمز التحقق الخاص بحسابك في SmartFood هو:</p>
        <h1>${otp}</h1>
        <p>هذا الرمز صالح لمدة 10 دقائق</p>
      </div>
    `;
    const isSent = await sendEmail(email, "تفعيل حساب SmartFood", emailContent);
    if (!isSent) {
      return res.status(500).json({ message: "Failed to send OTP, please try again" });
    }

    await usermodel.create({
      name,
      email,
      phone,
      password: passwordHash,
      otp,
      otpExpires,
      isVerified: false,
      points: 0,
      isAdmin: false,
    });

    res.status(201).json({ message: "success", info: "Check your inbox for OTP" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "error", error: error.message });
  }
};

// التحقق من OTP وتفعيل الحساب (مع التحقق من الصلاحية)
export const verifyOtp = async (req, res) => {
  const { email, otp } = req.body;
  try {
    const user = await usermodel.findOne({
      email,
      otp,
      otpExpires: { $gt: new Date() } // التأكد من أن الـ OTP لم ينتهِ
    });
    if (!user) {
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }
    user.isVerified = true;
    user.otp = null;
    user.otpExpires = null;
    await user.save();
    res.json({ message: "Account verified successfully" });
  } catch (error) {
    res.status(500).json({ message: "error", error: error.message });
  }
};

export const signin = async (req, res) => {
  try {
    const { identifier, password } = req.body;
    console.log('1. Received:', { identifier, password });

    if (!identifier || !password) {
      return res.status(400).json({ message: "Missing fields" });
    }

    console.log('2. Searching for user...');
    const user = await usermodel.findOne({
      $or: [{ email: identifier }, { phone: identifier }],
      isVerified: true
    });
    console.log('3. User found:', user ? user.email : 'No user');

    if (!user) {
      return res.status(401).json({ message: "User not found or not verified" });
    }

    console.log('4. Comparing password...');
    const match = await bcrypt.compare(password, user.password);
    console.log('5. Password match:', match);

    if (!match) {
      return res.status(401).json({ message: "Invalid password" });
    }

    console.log('6. Generating token...');
    const token = jwt.sign(
      { userId: user._id, isAdmin: user.isAdmin },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    const { password: _, otp: __, ...userData } = user._doc;
    res.json({ token, user: userData });
  } catch (error) {
    console.error('❌ CATASTROPHIC ERROR:', error);
    res.status(500).json({ message: error.message, stack: error.stack });
  }
};