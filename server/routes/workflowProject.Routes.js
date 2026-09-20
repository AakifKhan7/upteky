import express from "express";
import workflowProjectController from "../controller/workflow/workflowProject.Controller.js";
import workflowProjectHelper from "../helper/workflowProject.helper.js";
import { authenticateToken, verifyResourceOwnership } from "../middleware/authMiddleware.js";
import { validate, workflowProjectValidation } from "../middleware/validate.js";

const router = express.Router();

router.get("/", authenticateToken, workflowProjectController.list);
router.get("/:id", authenticateToken, verifyResourceOwnership(workflowProjectHelper.getOwner), workflowProjectController.list);
router.post("/", authenticateToken, validate(workflowProjectValidation.add), workflowProjectController.add);
router.put("/:id", authenticateToken, verifyResourceOwnership(workflowProjectHelper.getOwner), validate(workflowProjectValidation.update), workflowProjectController.update);
router.delete("/:id", authenticateToken, verifyResourceOwnership(workflowProjectHelper.getOwner), workflowProjectController.delete);

export default router;
