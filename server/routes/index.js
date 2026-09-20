import express from "express";
import { authLimiter, resetLimiter } from "../middleware/rateLimiter.js";
import healthRoutes from "./health.Routes.js";
import authRoutes from "./auth.Routes.js";
import exampleRoutes from "./example.Routes.js";
import workflowProjectRoutes from "./workflowProject.Routes.js";
import workflowArtifactRoutes from "./workflowArtifact.Routes.js";
import workflowAnalysisRoutes from "./workflowAnalysis.Routes.js";
import workflowSimulationRoutes from "./workflowSimulation.Routes.js";
import automationBlueprintRoutes from "./automationBlueprint.Routes.js";

const router = express.Router();

router.use("/health", healthRoutes);
router.use("/auth/reset-password", resetLimiter);
router.use("/auth", authLimiter, authRoutes);
router.use("/examples", exampleRoutes);
router.use("/workflow-projects", workflowProjectRoutes);
router.use("/workflow-artifacts", workflowArtifactRoutes);
router.use("/workflow-analyses", workflowAnalysisRoutes);
router.use("/workflow-simulations", workflowSimulationRoutes);
router.use("/automation-blueprints", automationBlueprintRoutes);

export default router;
