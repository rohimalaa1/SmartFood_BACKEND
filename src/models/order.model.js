import mongoose from "mongoose";

const orderSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  mealId: { type: mongoose.Schema.Types.ObjectId, ref: "Meal", required: true },
  quantity: { type: Number, default: 1 },
  address: { type: String, required: true },
  finalPrice: { type: Number, required: true },
  usedPoints: { type: Number, default: 0 },
  paymentMethod: { 
    type: String, 
    enum: ["cash", "card", "wallet"], 
    default: "cash" 
  },
  paymentStatus: { 
    type: String, 
    enum: ["pending", "paid", "failed", "refunded"], 
    default: "pending" 
  },
  paidAmount: { type: Number, default: 0 },
  status: { 
    type: String, 
    enum: ["pending", "preparing", "on_the_way", "delivered"], 
    default: "pending" 
  },
}, { timestamps: true });

export const ordermodel = mongoose.model("Order", orderSchema);