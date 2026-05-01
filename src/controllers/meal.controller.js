import { mealmodel } from "../models/meal.model.js";
import { surplusMealmodel } from "../models/surplusMeal.model.js";

export const getAllMeals = async (req, res) => {
  try {
    const meals = await mealmodel.find();
    const surplus = await surplusMealmodel.find().populate("mealId");
    const enriched = meals.map(meal => {
      const s = surplus.find(s => s.mealId?._id.toString() === meal._id.toString());
      return { ...meal._doc, surplusQuantity: s ? s.quantity : 0, discountPrice: s ? s.discountPrice : null };
    });
    res.json(enriched);
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getSurplusMeals = async (req, res) => {
  try {
    const surplus = await surplusMealmodel.find({ quantity: { $gt: 0 } }).populate("mealId");
    const result = surplus.map(s => ({ ...s.mealId._doc, surplusQuantity: s.quantity, discountPrice: s.discountPrice }));
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
};

// ✅ أضف هذه الدالة الجديدة
export const getMealById = async (req, res) => {
  try {
    const meal = await mealmodel.findById(req.params.id);
    if (!meal) return res.status(404).json({ message: "Meal not found" });

    let surplusData = null;
    if (meal.isSurplus) {
      surplusData = await surplusMealmodel.findOne({ mealId: meal._id });
    }

    const mealWithDiscount = {
      ...meal._doc,
      discountPrice: surplusData?.discountPrice || null,
      surplusQuantity: surplusData?.quantity || 0,
    };
    res.json(mealWithDiscount);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal server error" });
  }
};