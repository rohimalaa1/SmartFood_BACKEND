import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import dotenv from "dotenv";
import mongoose from "mongoose";
import path from "path";
import { fileURLToPath } from "url";
import authRoutes from "./src/routes/auth.routes.js";
import mealRoutes from "./src/routes/meal.routes.js";
import favoriteRoutes from "./src/routes/favorite.routes.js";
import orderRoutes from "./src/routes/order.routes.js";
import userRoutes from "./src/routes/user.routes.js";
import adminRoutes from "./src/routes/admin.routes.js";
import { seedInitialData } from "./src/utils/seedData.js";
import cloudinary from "./src/config/cloudinary.js";
import reviewRoutes from "./src/routes/review.routes.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// إعدادات CORS
const corsOptions = {
  origin: true, // يسمح بأي مصدر (للتطوير)
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
};

// تطبيق CORS على جميع المسارات
app.use(cors(corsOptions));

// الأمان والتحميل
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 5000, message: "Too many requests" })); 
app.use("/api/reviews", reviewRoutes);
// 

// خدمة الملفات الثابتة (للمجلد uploads) مع CORS
app.use('/uploads', cors(corsOptions), express.static(path.join(__dirname, 'uploads')));

// الاتصال بقاعدة البيانات
mongoose.connect(process.env.MONGO_URI, {
  serverSelectionTimeoutMS: 30000,
  socketTimeoutMS: 45000,
  family: 4, // إجبار IPv4 بدل IPv6
})
  .then(async () => {
    console.log("✅ MongoDB connected");
    await seedInitialData();
  })
  .catch(err => console.error("❌ MongoDB connection error:", err));

// المسارات (Routes)
app.use("/api/auth", authRoutes);
app.use("/api/meals", mealRoutes);
app.use("/api/favorites", favoriteRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/user", userRoutes);
app.use("/api/admin", adminRoutes);

app.get("/", (req, res) => res.send("SmartFood API"));

// التحقق من Cloudinary
console.log('Cloudinary config check:', cloudinary.config().cloud_name ? '✅ Cloudinary ready' : '❌ Cloudinary missing keys');

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server on port ${PORT}`));