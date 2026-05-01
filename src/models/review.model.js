import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema({
  mealId: { type: mongoose.Schema.Types.ObjectId, ref: "Meal", default: null },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  userName: { type: String, required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, required: true },
  type: { type: String, enum: ["meal", "restaurant"], default: "meal" },
  isApproved: { type: Boolean, default: true },
}, { timestamps: true });

export const reviewmodel = mongoose.model("Review", reviewSchema);