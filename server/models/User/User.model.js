import mongoose from "mongoose";

const UserSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, trim: true },
    profilePictureUrl: { type: String },
    bio: { type: String },
    location: { type: String },
    phone: { type: String },
    accountStatus: { type: mongoose.Schema.Types.ObjectId, ref: "Status", required: true },
    role: { type: mongoose.Schema.Types.ObjectId, ref: "UserRole", required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model("User", UserSchema);
