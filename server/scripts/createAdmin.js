import mongoose from "mongoose";
import dotenv from "dotenv";
import User from "../models/User/User.model.js";
import UserAuth from "../models/User/userAuth.model.js";
import roleHelper from "../helper/role.helper.js";
import statusHelper from "../helper/status.helper.js";
import passwordService from "../services/password.service.js";
import seedStatuses from "../seed/status.seeder.js";
import seedUserRoles from "../seed/userRoles.seeder.js";

dotenv.config();

const createAdmin = async () => {
  try {
    const required = ["MONGODB_URI", "ADMIN_EMAIL", "ADMIN_PASSWORD", "ADMIN_FIRST_NAME", "ADMIN_LAST_NAME"];
    const missing = required.filter((name) => !process.env[name]);
    if (missing.length) {
      throw new Error(`Missing environment variables: ${missing.join(", ")}`);
    }

    await mongoose.connect(process.env.MONGODB_URI);
    await seedStatuses();
    await seedUserRoles();

    const email = process.env.ADMIN_EMAIL.trim().toLowerCase();
    const existing = await UserAuth.findOne({ email, isDeleted: false });
    if (existing) {
      console.log("Admin account already exists");
      return;
    }

    const [accountStatus, role, password] = await Promise.all([
      statusHelper.getActiveStatusId(),
      roleHelper.findOrCreateRole("admin"),
      passwordService.hash(process.env.ADMIN_PASSWORD),
    ]);

    const user = new User({
      firstName: process.env.ADMIN_FIRST_NAME,
      lastName: process.env.ADMIN_LAST_NAME,
      accountStatus,
      role,
    });
    user.createdBy = user._id;
    await user.save();

    await UserAuth.create({ user: user._id, email, password, createdBy: user._id });
    console.log("Admin account created successfully");
  } catch (error) {
    console.error("Create admin error:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

await createAdmin();
