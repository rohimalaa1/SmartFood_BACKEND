import { mealmodel } from "../models/meal.model.js";
import { surplusMealmodel } from "../models/surplusMeal.model.js";
import { ordermodel } from "../models/order.model.js";

// إحصائيات الأدمن
export const getStats = async (req, res) => {
  try {
    const totalSold = await ordermodel.countDocuments();
    const surplusList = await surplusMealmodel.find();
    const totalSurplusLeft = surplusList.reduce((sum, s) => sum + s.quantity, 0);
    res.json({ totalSold, totalSurplusLeft });
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
};

// إضافة وجبة فائضة (الطريقة القديمة – بدون صورة)
export const addSurplusMeal = async (req, res) => {
  const { name, discountPrice, quantity, image } = req.body;
  try {
    const meal = await mealmodel.create({
      name,
      price: discountPrice + 20,
      image: image || "https://picsum.photos/id/145/200/150",
      isSurplus: true,
    });
    await surplusMealmodel.create({ mealId: meal._id, quantity, discountPrice });
    res.json({ message: "Added", meal });
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
};

// ✅ إضافة وجبة جديدة (عادية أو فائضة) مع رفع صورة - التخزين المحلي
export const addMeal = async (req, res) => {
  try {
    console.log('📦 req.body:', req.body);
    console.log('📸 req.file:', req.file);

    const { name, price, isSurplus, discountPrice, quantity, description } = req.body;

    let imageUrl = 'https://picsum.photos/200/150';
    if (req.file) {
      imageUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
      console.log('✅ Image uploaded locally:', imageUrl);
    }

    const meal = await mealmodel.create({
      name,
      price: parseFloat(price),
      image: imageUrl,
      isSurplus: isSurplus === 'true',
      description: description || "", // ✅ إضافة الوصف
    });

    if (isSurplus === 'true') {
      await surplusMealmodel.create({
        mealId: meal._id,
        quantity: parseInt(quantity),
        discountPrice: parseFloat(discountPrice),
      });
    }

    res.status(201).json({ message: 'Meal added successfully', meal });
  } catch (error) {
    console.error('🔥 FULL ERROR DETAILS:', error);
    console.error('🔥 STACK:', error.stack);
    res.status(500).json({ message: error.message, stack: error.stack });
  }
};

// تحديث كمية وجبة فائضة
export const updateSurplusQuantity = async (req, res) => {
  const { surplusId, quantity } = req.body;
  try {
    await surplusMealmodel.findByIdAndUpdate(surplusId, { quantity });
    res.json({ message: "Updated" });
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
};

// حذف وجبة فائضة (وحذف الوجبة الأصلية)
export const deleteSurplusMeal = async (req, res) => {
  const { surplusId } = req.params;
  try {
    const surplus = await surplusMealmodel.findByIdAndDelete(surplusId);
    if (surplus) await mealmodel.findByIdAndDelete(surplus.mealId);
    res.json({ message: "Deleted" });
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
};

// جلب جميع الوجبات الفائضة للأدمن
export const getAllSurplusForAdmin = async (req, res) => {
  try {
    const surplus = await surplusMealmodel.find().populate("mealId");
    res.json(surplus);
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
};

// جلب جميع الطلبات للأدمن
export const getAllOrders = async (req, res) => {
  try {
    const orders = await ordermodel.find()
      .populate("userId mealId")
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
};

// تحديث حالة الطلب
export const updateOrderStatus = async (req, res) => {
  const { orderId, status } = req.body;
  if (!["pending", "preparing", "on_the_way", "delivered"].includes(status)) {
    return res.status(400).json({ message: "Invalid status" });
  }
  try {
    const order = await ordermodel.findByIdAndUpdate(orderId, { status }, { new: true });
    if (!order) return res.status(404).json({ message: "Order not found" });
    res.json({ message: "Status updated", order });
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
};