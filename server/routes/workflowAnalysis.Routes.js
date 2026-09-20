import express from "express";
import workflowAnalysisController from "../controller/workflow/workflowAnalysis.Controller.js";
import workflowAnalysisHelper from "../helper/workflowAnalysis.helper.js";
import { authenticateToken, verifyResourceOwnership } from "../middleware/authMiddleware.js";
import { validate, workflowAnalysisValidation } from "../middleware/validate.js";

const router = express.Router();

router.get("/", authenticateToken, workflowAnalysisController.list);
router.get("/:id", authenticateToken, verifyResourceOwnership(workflowAnalysisHelper.getOwner), workflowAnalysisController.list);
router.post("/", authenticateToken, validate(workflowAnalysisValidation.add), workflowAnalysisController.add);
router.put("/:id", authenticateToken, verifyResourceOwnership(workflowAnalysisHelper.getOwner), validate(workflowAnalysisValidation.update), workflowAnalysisController.update);
router.delete("/:id", authenticateToken, verifyResourceOwnership(workflowAnalysisHelper.getOwner), workflowAnalysisController.delete);

export default router;
