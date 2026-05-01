import mongoose from "mongoose";
import { favoritemodel } from "../models/favorite.model.js";
import { mealmodel } from "../models/meal.model.js";

export const addFavorite = async (req, res) => {
  try {
    const { mealId } = req.body;
    const userId = req.user._id;

    console.log("📌 mealId received:", mealId);
    console.log("📌 userId:", userId);

    // التحقق من وجود mealId
    if (!mealId) {
      return res.status(400).json({ message: "mealId is required" });
    }

    // التحقق من أن mealId صحيح (ObjectId)
    if (!mongoose.Types.ObjectId.isValid(mealId)) {
      return res.status(400).json({ message: "Invalid mealId format" });
    }

    // التحقق من وجود الوجبة
    const meal = await mealmodel.findById(mealId);
    if (!meal) {
      return res.status(404).json({ message: "Meal not found" });
    }

    // التحقق من عدم وجود المفضلة مسبقاً
    const existing = await favoritemodel.findOne({ userId, mealId });
    if (existing) {
      return res.status(400).json({ message: "Already in favorites" });
    }

    // إنشاء المفضلة
    const favorite = await favoritemodel.create({ userId, mealId });
    console.log("✅ Favorite added:", favorite);

    res.status(201).json({ message: "Added to favorites", favorite });
  } catch (error) {
    console.error("❌ Error in addFavorite:", error);
    res.status(500).json({ message: "Internal server error", error: error.message });
  }
};

export const removeFavorite = async (req, res) => {
  try {
    const { mealId } = req.params;
    const userId = req.user._id;

    const result = await favoritemodel.findOneAndDelete({ userId, mealId });
    if (!result) {
      return res.status(404).json({ message: "Favorite not found" });
    }
    res.json({ message: "Removed from favorites" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getFavorites = async (req, res) => {
  try {
    const favs = await favoritemodel.find({ userId: req.user._id }).populate("mealId");
    const meals = favs.map(f => f.mealId).filter(m => m !== null);
    res.json(meals);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal server error" });
  }
};