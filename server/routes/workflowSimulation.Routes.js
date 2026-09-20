import express from "express";
import workflowSimulationController from "../controller/workflow/workflowSimulation.Controller.js";
import workflowSimulationHelper from "../helper/workflowSimulation.helper.js";
import { authenticateToken, verifyResourceOwnership } from "../middleware/authMiddleware.js";
import { validate, workflowSimulationValidation } from "../middleware/validate.js";

const router = express.Router();

router.get("/", authenticateToken, workflowSimulationController.list);
router.get("/:id", authenticateToken, verifyResourceOwnership(workflowSimulationHelper.getOwner), workflowSimulationController.list);
router.post("/", authenticateToken, validate(workflowSimulationValidation.add), workflowSimulationController.add);
router.put("/:id", authenticateToken, verifyResourceOwnership(workflowSimulationHelper.getOwner), validate(workflowSimulationValidation.update), workflowSimulationController.update);
router.delete("/:id", authenticateToken, verifyResourceOwnership(workflowSimulationHelper.getOwner), workflowSimulationController.delete);

export default router;
