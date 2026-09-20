import crypto from "crypto";
import dotenv from "dotenv";
import jwt from "jsonwebtoken";
import nodemailer from "nodemailer";
import User from "../../models/User/User.model.js";
import UserAuth from "../../models/User/userAuth.model.js";
import UserAuthActivity from "../../models/User/userAuthActivity.model.js";
import UserRole from "../../models/User/UserRole.model.js";
import statusHelper from "../../helper/status.helper.js";
import roleHelper from "../../helper/role.helper.js";
import passwordService from "../../services/password.service.js";

dotenv.config();

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: Number(process.env.EMAIL_PORT || 587),
  secure: process.env.EMAIL_SECURE === "true",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

const generateToken = (user) =>
  jwt.sign({ user: { id: user._id } }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "24h",
  });

const validateFields = (body, fields) => {
  for (const field of fields) {
    if (!body[field] || typeof body[field] !== "string" || body[field].trim() === "") {
      return { isValid: false, message: `${field} is required.` };
    }
  }
  return { isValid: true };
};

const logAuthActivity = async (userId, req, statusId) => {
  try {
    let ipAddress = req.ip;
    if (ipAddress === "::1" || ipAddress === "127.0.0.1") ipAddress = "localhost";
    if (ipAddress.startsWith("::ffff:")) ipAddress = ipAddress.replace("::ffff:", "");

    const deviceFingerprint = crypto
      .createHash("sha256")
      .update(req.headers["user-agent"] || "unknown")
      .digest("hex");

    await UserAuthActivity.create({
      user: userId,
      ipAddress,
      deviceFingerprint,
      status: statusId,
      createdBy: userId,
    });
  } catch (error) {
    console.error("Auth activity error:", error);
  }
};

const createAccount = async ({ firstName, lastName, email, password, roleName, location, bio }) => {
  const normalizedEmail = email.trim().toLowerCase();
  const existingUserAuth = await UserAuth.findOne({ email: normalizedEmail, isDeleted: false });
  if (existingUserAuth) {
    return { error: "User already exists with this email" };
  }

  const [passwordHash, statusId, roleId] = await Promise.all([
    passwordService.hash(password),
    statusHelper.getActiveStatusId(),
    roleHelper.findOrCreateRole(roleName),
  ]);

  const user = new User({
    firstName: firstName.trim(),
    lastName: lastName.trim(),
    location,
    bio,
    accountStatus: statusId,
    role: roleId,
  });
  user.createdBy = user._id;
  await user.save();

  await UserAuth.create({
    user: user._id,
    email: normalizedEmail,
    password: passwordHash,
    createdBy: user._id,
  });

  return { user, email: normalizedEmail, roleName };
};

const authController = {
  register: async (req, res) => {
    try {
      const validation = validateFields(req.body, ["firstName", "lastName", "email", "password"]);
      if (!validation.isValid) {
        return res.status(400).json({ message: validation.message });
      }
      if (!passwordService.validate(req.body.password)) {
        return res.status(400).json({ message: passwordService.requirements });
      }

      const account = await createAccount({ ...req.body, roleName: "user" });
      if (account.error) {
        return res.status(400).json({ message: account.error });
      }

      const statusId = await statusHelper.getActiveStatusId();
      await logAuthActivity(account.user._id, req, statusId);

      res.status(201).json({
        message: "User registered successfully",
        token: generateToken(account.user),
        user: {
          id: account.user._id,
          firstName: account.user.firstName,
          lastName: account.user.lastName,
          email: account.email,
          role: account.roleName,
        },
      });
    } catch (error) {
      console.error("Registration error:", error);
      res.status(500).json({ message: "Server error during registration", error: error.message });
    }
  },

  registerAdmin: async (req, res) => {
    try {
      const validation = validateFields(req.body, ["firstName", "lastName", "email", "password"]);
      if (!validation.isValid) {
        return res.status(400).json({ message: validation.message });
      }
      if (!passwordService.validate(req.body.password)) {
        return res.status(400).json({ message: passwordService.requirements });
      }

      const account = await createAccount({ ...req.body, roleName: "admin" });
      if (account.error) {
        return res.status(400).json({ message: account.error });
      }

      const statusId = await statusHelper.getActiveStatusId();
      await logAuthActivity(account.user._id, req, statusId);

      res.status(201).json({
        message: "Admin registered successfully",
        token: generateToken(account.user),
        user: {
          id: account.user._id,
          firstName: account.user.firstName,
          lastName: account.user.lastName,
          email: account.email,
          role: account.roleName,
        },
      });
    } catch (error) {
      console.error("Admin registration error:", error);
      res.status(500).json({ message: "Server error during admin registration", error: error.message });
    }
  },

  login: async (req, res) => {
    try {
      const validation = validateFields(req.body, ["email", "password"]);
      if (!validation.isValid) {
        return res.status(400).json({ message: validation.message });
      }

      const email = req.body.email.trim().toLowerCase();
      const userAuth = await UserAuth.findOne({ email, isDeleted: false });
      if (!userAuth || !(await passwordService.compare(req.body.password, userAuth.password))) {
        return res.status(400).json({ message: "Invalid credentials" });
      }

      const user = await User.findOne({ _id: userAuth.user, isDeleted: false }).populate({
        path: "role",
        match: { isDeleted: false },
        select: "name",
      });
      if (!user) {
        return res.status(404).json({ message: "User profile not found" });
      }
      if (!(await statusHelper.isActiveStatus(user.accountStatus))) {
        return res.status(403).json({ message: "User account is not active" });
      }

      const statusId = await statusHelper.getActiveStatusId();
      await logAuthActivity(user._id, req, statusId);

      res.json({
        message: "Login successful",
        token: generateToken(user),
        user: {
          id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
          email,
          profilePictureUrl: user.profilePictureUrl,
          role: user.role?.name,
        },
      });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ message: "Server error during login", error: error.message });
    }
  },

  refreshToken: async (req, res) => {
    try {
      const token = req.headers.authorization?.startsWith("Bearer ")
        ? req.headers.authorization.slice(7)
        : null;
      if (!token) {
        return res.status(401).json({ message: "No token provided" });
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET, { ignoreExpiration: true });
      const user = await User.findOne({ _id: decoded.user.id, isDeleted: false });
      if (!user) {
        return res.status(401).json({ message: "User not found" });
      }
      if (!(await statusHelper.isActiveStatus(user.accountStatus))) {
        return res.status(403).json({ message: "User account is not active" });
      }

      res.json({ message: "Token refreshed successfully", token: generateToken(user) });
    } catch (error) {
      console.error("Token refresh error:", error);
      res.status(401).json({ message: "Invalid token" });
    }
  },

  forgotPassword: async (req, res) => {
    try {
      const validation = validateFields(req.body, ["email"]);
      if (!validation.isValid) {
        return res.status(400).json({ message: validation.message });
      }

      const email = req.body.email.trim().toLowerCase();
      const userAuth = await UserAuth.findOne({ email, isDeleted: false });
      if (!userAuth) {
        return res.status(404).json({ message: "No account found with this email" });
      }

      const resetToken = crypto.randomBytes(32).toString("hex");
      userAuth.resetPasswordToken = resetToken;
      userAuth.resetPasswordExpires = Date.now() + 60 * 60 * 1000;
      userAuth.updatedBy = userAuth.user;
      await userAuth.save();

      const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;
      await transporter.sendMail({
        from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
        to: email,
        subject: "Password reset request",
        text: `Reset your password within one hour: ${resetUrl}`,
        html: `<p>Reset your password within one hour:</p><p><a href="${resetUrl}">Reset password</a></p>`,
      });

      res.json({ message: "Password reset email sent" });
    } catch (error) {
      console.error("Forgot password error:", error);
      res.status(500).json({ message: "Error sending password reset email", error: error.message });
    }
  },

  resetPassword: async (req, res) => {
    try {
      const validation = validateFields(req.body, ["token", "newPassword"]);
      if (!validation.isValid) {
        return res.status(400).json({ message: validation.message });
      }
      if (!passwordService.validate(req.body.newPassword)) {
        return res.status(400).json({ message: passwordService.requirements });
      }

      const userAuth = await UserAuth.findOne({
        resetPasswordToken: req.body.token,
        resetPasswordExpires: { $gt: Date.now() },
        isDeleted: false,
      });
      if (!userAuth) {
        return res.status(400).json({ message: "Invalid or expired token" });
      }

      userAuth.password = await passwordService.hash(req.body.newPassword);
      userAuth.resetPasswordToken = undefined;
      userAuth.resetPasswordExpires = undefined;
      userAuth.updatedBy = userAuth.user;
      await userAuth.save();

      res.json({ message: "Password reset successful" });
    } catch (error) {
      console.error("Reset password error:", error);
      res.status(500).json({ message: "Error resetting password", error: error.message });
    }
  },

  logout: async (req, res) => {
    try {
      const activity = await UserAuthActivity.findOne({
        user: req.user.id,
        logoutAt: null,
        isDeleted: false,
      }).sort({ createdAt: -1 });

      if (activity) {
        activity.logoutAt = new Date();
        activity.updatedBy = req.user.id;
        await activity.save();
      }

      res.json({ message: "Logged out successfully" });
    } catch (error) {
      console.error("Logout error:", error);
      res.status(500).json({ message: "Error during logout", error: error.message });
    }
  },

  getMe: async (req, res) => {
    try {
      const user = await User.findOne({ _id: req.user.id, isDeleted: false }).populate({
        path: "role",
        match: { isDeleted: false },
        select: "name",
      });
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const userAuth = await UserAuth.findOne({ user: user._id, isDeleted: false }).select("email");
      if (!userAuth) {
        return res.status(404).json({ message: "Authentication record not found" });
      }

      res.json({
        message: "User fetched successfully",
        user: {
          id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: userAuth.email,
          profilePictureUrl: user.profilePictureUrl,
          bio: user.bio,
          role: user.role?.name,
          location: user.location,
        },
      });
    } catch (error) {
      console.error("Get user error:", error);
      res.status(500).json({ message: "Server error retrieving user data", error: error.message });
    }
  },

  changePassword: async (req, res) => {
    try {
      const validation = validateFields(req.body, ["currentPassword", "newPassword"]);
      if (!validation.isValid) {
        return res.status(400).json({ message: validation.message });
      }
      if (!passwordService.validate(req.body.newPassword)) {
        return res.status(400).json({ message: passwordService.requirements });
      }

      const userAuth = await UserAuth.findOne({ user: req.user.id, isDeleted: false });
      if (!userAuth) {
        return res.status(404).json({ message: "User not found" });
      }
      if (!(await passwordService.compare(req.body.currentPassword, userAuth.password))) {
        return res.status(400).json({ message: "Current password is incorrect" });
      }

      userAuth.password = await passwordService.hash(req.body.newPassword);
      userAuth.updatedBy = req.user.id;
      await userAuth.save();

      res.json({ message: "Password changed successfully" });
    } catch (error) {
      console.error("Change password error:", error);
      res.status(500).json({ message: "Error changing password", error: error.message });
    }
  },
};

export default authController;
