import express from "express";
import exampleController from "../controller/example/example.Controller.js";
import exampleHelper from "../helper/example.helper.js";
import { authenticateToken, verifyResourceOwnership } from "../middleware/authMiddleware.js";
import { exampleValidation, validate } from "../middleware/validate.js";

const router = express.Router();

router.get("/", authenticateToken, exampleController.list);
router.get("/:id", authenticateToken, verifyResourceOwnership(exampleHelper.getOwner), exampleController.list);
router.post("/", authenticateToken, validate(exampleValidation.add), exampleController.add);
router.put("/:id", authenticateToken, verifyResourceOwnership(exampleHelper.getOwner), validate(exampleValidation.update), exampleController.update);
router.delete("/:id", authenticateToken, verifyResourceOwnership(exampleHelper.getOwner), exampleController.delete);

export default router;
