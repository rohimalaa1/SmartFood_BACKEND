import mongoose from "mongoose";

const surplusMealSchema = new mongoose.Schema({
  mealId: { type: mongoose.Schema.Types.ObjectId, ref: "Meal", required: true },
  quantity: { type: Number, required: true, default: 0 },
  discountPrice: { type: Number, required: true },
});

export const surplusMealmodel = mongoose.model("SurplusMeal", surplusMealSchema);