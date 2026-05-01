import { reviewmodel } from "../models/review.model.js";
import { mealmodel } from "../models/meal.model.js";

// تقييمات الوجبات
export const addReview = async (req, res) => {
  try {
    const { mealId, rating, comment } = req.body;
    const userId = req.user._id;
    const userName = req.user.name;

    const meal = await mealmodel.findById(mealId);
    if (!meal) return res.status(404).json({ message: "Meal not found" });

    const existingReview = await reviewmodel.findOne({ mealId, userId, type: "meal" });
    if (existingReview) {
      return res.status(400).json({ message: "You already reviewed this meal" });
    }

    const review = await reviewmodel.create({
      mealId,
      userId,
      userName,
      rating,
      comment,
      type: "meal",
    });

    res.status(201).json({ message: "Review added", review });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getMealReviews = async (req, res) => {
  try {
    const { mealId } = req.params;
    const reviews = await reviewmodel.find({ mealId, type: "meal", isApproved: true })
      .sort({ createdAt: -1 });
    
    const averageRating = reviews.length > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
      : 0;

    res.json({ reviews, averageRating, totalReviews: reviews.length });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getAllReviews = async (req, res) => {
  try {
    const reviews = await reviewmodel.find()
      .populate("mealId", "name")
      .populate("userId", "name email")
      .sort({ createdAt: -1 });
    res.json(reviews);
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
};

export const deleteReview = async (req, res) => {
  try {
    const { id } = req.params;
    await reviewmodel.findByIdAndDelete(id);
    res.json({ message: "Review deleted" });
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
};

export const updateReviewStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isApproved } = req.body;
    const review = await reviewmodel.findByIdAndUpdate(id, { isApproved }, { new: true });
    res.json({ message: "Review status updated", review });
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
};

// تقييمات المطعم
export const addRestaurantReview = async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const userId = req.user._id;
    const userName = req.user.name;

    const existingReview = await reviewmodel.findOne({ userId, type: "restaurant" });
    if (existingReview) {
      return res.status(400).json({ message: "You already reviewed the restaurant" });
    }

    const review = await reviewmodel.create({
      userId,
      userName,
      rating,
      comment,
      type: "restaurant",
      mealId: null,
    });

    res.status(201).json({ message: "Restaurant review added", review });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getRestaurantReviews = async (req, res) => {
  try {
    const reviews = await reviewmodel.find({ type: "restaurant", isApproved: true })
      .sort({ createdAt: -1 })
      .limit(20);
    res.json(reviews);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal server error" });
  }
};