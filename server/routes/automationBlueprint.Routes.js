import express from "express";
import automationBlueprintController from "../controller/workflow/automationBlueprint.Controller.js";
import automationBlueprintHelper from "../helper/automationBlueprint.helper.js";
import { authenticateToken, verifyResourceOwnership } from "../middleware/authMiddleware.js";
import { automationBlueprintValidation, validate } from "../middleware/validate.js";

const router = express.Router();

router.get("/", authenticateToken, automationBlueprintController.list);
router.get("/:id", authenticateToken, verifyResourceOwnership(automationBlueprintHelper.getOwner), automationBlueprintController.list);
router.post("/", authenticateToken, validate(automationBlueprintValidation.add), automationBlueprintController.add);
router.put("/:id", authenticateToken, verifyResourceOwnership(automationBlueprintHelper.getOwner), validate(automationBlueprintValidation.update), automationBlueprintController.update);
router.delete("/:id", authenticateToken, verifyResourceOwnership(automationBlueprintHelper.getOwner), automationBlueprintController.delete);

export default router;
