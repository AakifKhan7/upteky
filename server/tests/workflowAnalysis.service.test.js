import assert from "node:assert/strict";
import test from "node:test";
import mongoose from "mongoose";
import { resolveNodeTypeName } from "../services/workflowAnalysis.service.js";

test("workflow analysis preserves lookup node type names for AI review", () => {
  const approvalId = new mongoose.Types.ObjectId();
  const namesById = new Map([[approvalId.toString(), "approval"]]);

  assert.equal(resolveNodeTypeName(approvalId, namesById), "approval");
  assert.equal(resolveNodeTypeName({ _id: approvalId, name: "approval" }, namesById), "approval");
  assert.equal(resolveNodeTypeName("manual-data-entry", namesById), "manual-data-entry");
});
