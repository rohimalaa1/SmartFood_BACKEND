import mongoose from "mongoose";

const pointHistorySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  pointsChange: { type: Number, required: true },
  reason: { type: String, required: true },
}, { timestamps: true });

export const pointHistorymodel = mongoose.model("PointHistory", pointHistorySchema);