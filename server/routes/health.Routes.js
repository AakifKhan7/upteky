import express from "express";
import healthController from "../controller/system/health.Controller.js";

const router = express.Router();

router.get("/", healthController.list);

export default router;
