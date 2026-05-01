import { mealmodel } from "../models/meal.model.js";
import { surplusMealmodel } from "../models/surplusMeal.model.js";
import { usermodel } from "../models/user.model.js";
import bcrypt from "bcrypt";

export const seedInitialData = async () => {
  const mealsCount = await mealmodel.countDocuments();
  if (mealsCount === 0) {
    const meals = await mealmodel.insertMany([
      { name: "شاورما عادي", price: 50, image: "https://picsum.photos/id/30/200/150", isSurplus: false },
      { name: "شاورما فائض", price: 50, image: "https://picsum.photos/id/30/200/150", isSurplus: true },
      { name: "بيتزا عادي", price: 80, image: "https://picsum.photos/id/106/200/150", isSurplus: false },
      { name: "بيتزا فائض", price: 80, image: "https://picsum.photos/id/106/200/150", isSurplus: true },
      { name: "فلافل", price: 20, image: "https://picsum.photos/id/127/200/150", isSurplus: false },
    ]);
    await surplusMealmodel.insertMany([
      { mealId: meals[1]._id, quantity: 5, discountPrice: 30 },
      { mealId: meals[3]._id, quantity: 3, discountPrice: 50 },
    ]);
  }
  const adminExists = await usermodel.findOne({ isAdmin: true });
  if (!adminExists) {
    const hashed = await bcrypt.hash("admin123", 10);
    await usermodel.create({
      name: "Admin",
      email: "admin@example.com",
      phone: "admin",
      password: hashed,
      isAdmin: true,
      isVerified: true,
    });
  }
};