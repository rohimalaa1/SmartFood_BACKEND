import mongoose from "mongoose";

const mealSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String, default: "" }, // أضف هذا السطر
  price: { type: Number, required: true },
  image: { type: String, default: "https://picsum.photos/200/150" },
  isSurplus: { type: Boolean, default: false },
});

export const mealmodel = mongoose.model("Meal", mealSchema);