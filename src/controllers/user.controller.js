import { pointHistorymodel } from "../models/pointHistory.model.js";
import { favoritemodel } from "../models/favorite.model.js";

export const getProfile = async (req, res) => {
  try {
    const favorites = await favoritemodel.find({ userId: req.user._id }).populate("mealId");
    const pointHistory = await pointHistorymodel.find({ userId: req.user._id }).sort({ createdAt: -1 });
    const { password, otp, ...userData } = req.user._doc;
    res.json({ user: userData, favorites: favorites.map(f => f.mealId), pointHistory });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getPointsHistory = async (req, res) => {
  try {
    const history = await pointHistorymodel.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json(history);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal server error" });
  }
};