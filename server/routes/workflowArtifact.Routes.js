import express from "express";
import workflowArtifactController from "../controller/workflow/workflowArtifact.Controller.js";
import workflowArtifactHelper from "../helper/workflowArtifact.helper.js";
import { authenticateToken, verifyResourceOwnership } from "../middleware/authMiddleware.js";
import { artifactUpload } from "../middleware/upload.js";
import { validate, workflowArtifactValidation } from "../middleware/validate.js";

const router = express.Router();

router.get("/", authenticateToken, workflowArtifactController.list);
router.get("/:id", authenticateToken, verifyResourceOwnership(workflowArtifactHelper.getOwner), workflowArtifactController.list);
router.post("/", authenticateToken, artifactUpload.single("file"), validate(workflowArtifactValidation.add), workflowArtifactController.add);
router.put("/:id", authenticateToken, verifyResourceOwnership(workflowArtifactHelper.getOwner), validate(workflowArtifactValidation.update), workflowArtifactController.update);
router.delete("/:id", authenticateToken, verifyResourceOwnership(workflowArtifactHelper.getOwner), workflowArtifactController.delete);

export default router;
