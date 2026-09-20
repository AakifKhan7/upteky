import express from "express";
import authController from "../controller/auth/auth.Controller.js";
import { authenticateToken, isAdmin } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/register", authController.register);
router.post("/login", authController.login);
router.post("/forgot-password", authController.forgotPassword);
router.post("/reset-password", authController.resetPassword);
router.post("/refresh-token", authController.refreshToken);

router.post("/logout", authenticateToken, authController.logout);
router.get("/me", authenticateToken, authController.getMe);
router.post("/change-password", authenticateToken, authController.changePassword);

router.post("/register-admin", authenticateToken, isAdmin, authController.registerAdmin);

export default router;
