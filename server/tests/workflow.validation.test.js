import assert from "node:assert/strict";
import test from "node:test";
import mongoose from "mongoose";
import {
  validate,
  workflowAnalysisValidation,
  workflowProjectValidation,
  workflowSimulationValidation,
} from "../middleware/validate.js";
import WorkflowAnalysis from "../models/Workflow/workflowAnalysis.model.js";
import WorkflowProject from "../models/Workflow/workflowProject.model.js";

const runValidation = (schema, body) => {
  const req = { body };
  let statusCode;
  let payload;
  let nextCalled = false;
  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(value) {
      payload = value;
      return this;
    },
  };

  validate(schema)(req, res, () => {
    nextCalled = true;
  });
  return { req, statusCode, payload, nextCalled };
};

test("workflow project validation accepts whitelisted project fields", () => {
  const result = runValidation(workflowProjectValidation.add, {
    name: " Order to quote ",
    description: "Current sales workflow",
    businessArea: "Sales operations",
    isDeleted: true,
    createdBy: new mongoose.Types.ObjectId().toString(),
  });

  assert.equal(result.nextCalled, true);
  assert.deepEqual(result.req.body, {
    name: "Order to quote",
    description: "Current sales workflow",
    businessArea: "Sales operations",
  });
});

test("workflow analysis rejects missing evidence with a 400 response", () => {
  const result = runValidation(workflowAnalysisValidation.add, {
    projectId: new mongoose.Types.ObjectId().toString(),
    artifactIds: [],
  });

  assert.equal(result.statusCode, 400);
  assert.match(result.payload.message, /at least 1 items/);
  assert.equal(result.nextCalled, false);
});

test("workflow simulation applies the standard workday default", () => {
  const result = runValidation(workflowSimulationValidation.add, {
    analysisId: new mongoose.Types.ObjectId().toString(),
    dailyItems: 50,
    availableEmployees: 3,
  });

  assert.equal(result.nextCalled, true);
  assert.equal(result.req.body.workingMinutesPerDay, 480);
});

test("workflow models contain audit fields and timestamps", () => {
  for (const model of [WorkflowProject, WorkflowAnalysis]) {
    assert.ok(model.schema.path("createdBy"));
    assert.ok(model.schema.path("updatedBy"));
    assert.ok(model.schema.path("isDeleted"));
    assert.ok(model.schema.path("createdAt"));
    assert.ok(model.schema.path("updatedAt"));
  }
});
