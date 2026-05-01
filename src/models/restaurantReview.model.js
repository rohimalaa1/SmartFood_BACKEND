import mongoose from "mongoose";

const restaurantReviewSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  userName: { type: String, required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, required: true },
  isApproved: { type: Boolean, default: true },
}, { timestamps: true });

export const restaurantReviewmodel = mongoose.model("RestaurantReview", restaurantReviewSchema);