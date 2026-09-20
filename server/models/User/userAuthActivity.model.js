import mongoose from "mongoose";

const userAuthActivitySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    ipAddress: { type: String },
    deviceFingerprint: { type: String },
    loginAt: { type: Date, default: Date.now },
    logoutAt: { type: Date },
    status: { type: mongoose.Schema.Types.ObjectId, ref: "Status" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model("UserAuthActivity", userAuthActivitySchema);
