import Stripe from "stripe";
import { ordermodel } from "../models/order.model.js";
import { paymentmodel } from "../models/payment.model.js";
import { usermodel } from "../models/user.model.js";
import { pointHistorymodel } from "../models/pointHistory.model.js";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// إنشاء جلسة دفع جديدة
export const createCheckoutSession = async (req, res) => {
  try {
    const { orderId } = req.body;
    const userId = req.user._id;

    // جلب تفاصيل الطلب
    const order = await ordermodel.findById(orderId).populate("mealId");
    if (!order) return res.status(404).json({ message: "Order not found" });
    if (order.userId.toString() !== userId.toString()) {
      return res.status(403).json({ message: "Unauthorized" });
    }

    // منع الدفع المتكرر
    const existingPayment = await paymentmodel.findOne({ orderId, status: "paid" });
    if (existingPayment) {
      return res.status(400).json({ message: "Order already paid" });
    }

    // تحضير بيانات Stripe Checkout
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: "egp",
            product_data: {
              name: order.mealId.name,
              description: `طلب رقم ${order._id.toString().slice(-6)}`,
              images: [order.mealId.image],
            },
            unit_amount: Math.round(order.finalPrice * 100),
          },
          quantity: order.quantity,
        },
      ],
      mode: "payment",
      success_url: `${process.env.FRONTEND_URL}/payment-success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.FRONTEND_URL}/cart`,
      metadata: {
        orderId: order._id.toString(),
        userId: userId.toString(),
      },
    });

    // حفظ سجل الدفع في قاعدة البيانات
    await paymentmodel.create({
      orderId: order._id,
      userId,
      stripeSessionId: session.id,
      amount: order.finalPrice,
      status: "pending",
    });

    res.json({ sessionId: session.id, url: session.url });
  } catch (error) {
    console.error("Checkout error:", error);
    res.status(500).json({ message: error.message });
  }
};

// تأكيد نجاح الدفع (للواجهة الأمامية)
export const confirmPayment = async (req, res) => {
  try {
    const { sessionId } = req.body;
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    
    if (session.payment_status !== "paid") {
      return res.status(400).json({ message: "Payment not completed" });
    }

    const payment = await paymentmodel.findOne({ stripeSessionId: sessionId });
    if (!payment) return res.status(404).json({ message: "Payment record not found" });

    if (payment.status === "paid") {
      return res.json({ message: "Already confirmed", orderId: payment.orderId });
    }

    // تحديث حالة الدفع في جدول payments
    payment.status = "paid";
    payment.paidAt = new Date();
    payment.paymentIntentId = session.payment_intent;
    await payment.save();

    // ✅ تحديث حالة الطلب في ordermodel (paymentStatus و paidAmount و status)
    const order = await ordermodel.findByIdAndUpdate(
      payment.orderId,
      { 
        paymentStatus: "paid",
        paidAmount: payment.amount,
        status: "pending"  // يبقى pending حتى يتم تجهيز الطلب
      },
      { new: true }
    );

    // ✅ إضافة النقاط للمستخدم بعد الدفع الناجح
    if (order && order.paymentMethod === "card") {
      const pointsEarned = 10 * order.quantity;
      const user = await usermodel.findById(order.userId);
      const newPoints = (user?.points || 0) + pointsEarned;
      await usermodel.findByIdAndUpdate(order.userId, { points: newPoints });
      
      await pointHistorymodel.create({
        userId: order.userId,
        pointsChange: pointsEarned,
        reason: "Card purchase completed",
      });
      
      console.log(`✅ Points added: +${pointsEarned} for user ${order.userId}`);
    }

    console.log(`✅ Payment confirmed for order ${payment.orderId}`);
    res.json({ message: "Payment confirmed", orderId: payment.orderId });
  } catch (error) {
    console.error("Confirm error:", error);
    res.status(500).json({ message: error.message });
  }
};

// ويب هوك (Webhook) لاستقبال الأحداث من Stripe
export const handleStripeWebhook = async (req, res) => {
  const sig = req.headers["stripe-signature"];
  let event;

  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    console.error("Webhook signature verification failed:", err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // معالجة حدث checkout.session.completed
  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    const { orderId, userId } = session.metadata;

    const payment = await paymentmodel.findOne({ stripeSessionId: session.id });
    if (payment && payment.status !== "paid") {
      payment.status = "paid";
      payment.paidAt = new Date();
      payment.paymentIntentId = session.payment_intent;
      await payment.save();

      // ✅ تحديث الطلب
      const order = await ordermodel.findByIdAndUpdate(
        orderId,
        { 
          paymentStatus: "paid",
          paidAmount: payment.amount,
          status: "pending"
        },
        { new: true }
      );

      // ✅ إضافة النقاط
      if (order && order.paymentMethod === "card") {
        const pointsEarned = 10 * order.quantity;
        const user = await usermodel.findById(userId);
        const newPoints = (user?.points || 0) + pointsEarned;
        await usermodel.findByIdAndUpdate(userId, { points: newPoints });
        
        await pointHistorymodel.create({
          userId: userId,
          pointsChange: pointsEarned,
          reason: "Card purchase completed (webhook)",
        });
      }

      console.log(`✅ Payment completed for order ${orderId}`);
    }
  }

  res.json({ received: true });
};