import { ordermodel } from "../models/order.model.js";
import { surplusMealmodel } from "../models/surplusMeal.model.js";
import { pointHistorymodel } from "../models/pointHistory.model.js";
import { mealmodel } from "../models/meal.model.js";
import { usermodel } from "../models/user.model.js";

export const createOrder = async (req, res) => {
  console.log("ORDER BODY:", req.body);
  const { mealId, address, usedPoints, quantity = 1, paymentMethod = "cash" } = req.body;
  try {
    const meal = await mealmodel.findById(mealId);
    if (!meal) return res.status(404).json({ message: "Meal not found" });

    let finalPrice = meal.price * quantity;
    let pointsEarned = 10 * quantity;
    let surplusData = null;
    let paymentStatus = "pending";
    let paidAmount = 0;

    if (meal.isSurplus) {
      surplusData = await surplusMealmodel.findOne({ mealId });
      if (!surplusData || surplusData.quantity < quantity) return res.status(400).json({ message: "Out of stock" });
      finalPrice = surplusData.discountPrice * quantity;
    }

    let newPoints = req.user.points;
    
    if (usedPoints === 100 && meal.isSurplus && req.user.points >= 100) {
      finalPrice = 0;
      pointsEarned = 0;
      newPoints -= 100;
      paymentStatus = "paid";
      paidAmount = 0;
    } else {
      // أضف النقاط فوراً لجميع طرق الدفع (كاش، فيزا، محفظة)
      newPoints += pointsEarned;
      paidAmount = finalPrice;
      
      if (paymentMethod === "cash") {
        paymentStatus = "pending";
      } else if (paymentMethod === "wallet" || paymentMethod === "card") {
        paymentStatus = "paid";
      }
    }

    if (meal.isSurplus && surplusData) {
      surplusData.quantity -= quantity;
      await surplusData.save();
    }

    const order = await ordermodel.create({
      userId: req.user._id,
      mealId,
      quantity,
      address,
      finalPrice,
      usedPoints: usedPoints || 0,
      paymentMethod,
      paymentStatus,
      paidAmount,
      status: "pending"
    });

    // أضف النقاط فوراً (حتى للكاش)
    await pointHistorymodel.create({
      userId: req.user._id,
      pointsChange: usedPoints === 100 ? -100 : pointsEarned,
      reason: usedPoints === 100 ? "Free surplus" : "Purchase"
    });
    await usermodel.findByIdAndUpdate(req.user._id, { points: newPoints });
    
    console.log("✅ Points added:", pointsEarned, "New points:", newPoints);
    res.json({ message: "Order created", order, newPoints });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const createBatchOrder = async (req, res) => {
  const { items, address, usedPoints = 0, paymentMethod = "cash" } = req.body;
  const user = req.user;
  try {
    if (!items || !items.length) return res.status(400).json({ message: "No items" });

    let totalPointsEarned = 0;
    let newPoints = user.points;
    const orders = [];

    for (const item of items) {
      const meal = await mealmodel.findById(item.mealId);
      if (!meal) return res.status(404).json({ message: `Meal ${item.mealId} not found` });
      if (meal.isSurplus) {
        const surplus = await surplusMealmodel.findOne({ mealId: meal._id });
        if (!surplus || surplus.quantity < item.quantity) {
          return res.status(400).json({ message: `Not enough stock for ${meal.name}` });
        }
      }
    }

    let finalTotalPrice = 0;
    for (const item of items) {
      const meal = await mealmodel.findById(item.mealId);
      let unitPrice = meal.price;
      let points = 10 * item.quantity;
      if (meal.isSurplus) {
        const surplus = await surplusMealmodel.findOne({ mealId: meal._id });
        unitPrice = surplus.discountPrice;
        surplus.quantity -= item.quantity;
        await surplus.save();
      }
      const itemTotal = unitPrice * item.quantity;
      finalTotalPrice += itemTotal;
      totalPointsEarned += points;
    }

    let paymentStatus = "pending";
    let paidAmount = 0;

    if (usedPoints === 100 && user.points >= 100) {
      finalTotalPrice = 0;
      totalPointsEarned = 0;
      newPoints -= 100;
      paymentStatus = "paid";
      paidAmount = 0;
    } else if (paymentMethod === "cash") {
      paymentStatus = "pending";
      paidAmount = finalTotalPrice;
    } else if (paymentMethod === "wallet") {
      paymentStatus = "paid";
      paidAmount = finalTotalPrice;
      newPoints += totalPointsEarned;
    } else if (paymentMethod === "card") {
      paymentStatus = "pending";
      paidAmount = finalTotalPrice;
    } else {
      newPoints += totalPointsEarned;
    }

    for (const item of items) {
      const meal = await mealmodel.findById(item.mealId);
      let unitPrice = meal.price;
      if (meal.isSurplus) {
        const surplus = await surplusMealmodel.findOne({ mealId: meal._id });
        unitPrice = surplus.discountPrice;
      }
      const order = await ordermodel.create({
        userId: user._id,
        mealId: meal._id,
        quantity: item.quantity,
        address,
        finalPrice: unitPrice * item.quantity,
        usedPoints: 0,
        paymentMethod,
        paymentStatus,
        paidAmount: (unitPrice * item.quantity) / finalTotalPrice * paidAmount,
        status: "pending",
      });
      orders.push(order);
    }

    if (paymentMethod !== "cash" && usedPoints !== 100) {
      await pointHistorymodel.create({
        userId: user._id,
        pointsChange: totalPointsEarned,
        reason: "Batch purchase",
      });
      await usermodel.findByIdAndUpdate(user._id, { points: newPoints });
    } else if (usedPoints === 100) {
      await pointHistorymodel.create({
        userId: user._id,
        pointsChange: -100,
        reason: "Redeemed points for batch",
      });
      await usermodel.findByIdAndUpdate(user._id, { points: newPoints });
    }

    console.log("USER ID:", user._id, "NEW POINTS:", newPoints);
    res.json({ message: "Orders placed successfully", orders, newPoints });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getUserOrders = async (req, res) => {
  try {
    const orders = await ordermodel.find({ userId: req.user._id })
      .populate("mealId")
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getOrderStatus = async (req, res) => {
  try {
    const order = await ordermodel.findOne({ _id: req.params.orderId, userId: req.user._id });
    if (!order) return res.status(404).json({ message: "Order not found" });
    res.json({ status: order.status, updatedAt: order.updatedAt });
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
};

// دالة تحديث الدفع (للكاش بعد الاستلام)
export const updateOrderPayment = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { paymentStatus, paidAmount } = req.body;
    const order = await ordermodel.findByIdAndUpdate(
      orderId,
      { paymentStatus, paidAmount },
      { new: true }
    );
    if (!order) return res.status(404).json({ message: "Order not found" });
    
    // إذا تم الدفع بنجاح، أضف النقاط للمستخدم (إذا لم تكن قد أضيفت بالفعل)
    if (paymentStatus === "paid" && order.paymentMethod === "cash" && order.paymentStatus !== "paid") {
      const pointsEarned = 10 * order.quantity;
      const user = await usermodel.findById(order.userId);
      const newPoints = user.points + pointsEarned;
      await usermodel.findByIdAndUpdate(order.userId, { points: newPoints });
      await pointHistorymodel.create({
        userId: order.userId,
        pointsChange: pointsEarned,
        reason: "Cash order completed",
      });
      console.log("✅ Cash order points added:", pointsEarned);
    }
    
    res.json({ message: "Payment updated", order });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal server error" });
  }
};