import assert from "node:assert/strict";
import test from "node:test";
import aiClient from "../services/aiClient.service.js";

test("AI client returns a clear 503 when configuration is missing", async () => {
  const previousUrl = process.env.AI_SERVICE_URL;
  const previousSecret = process.env.AI_SERVICE_SECRET;
  delete process.env.AI_SERVICE_URL;
  delete process.env.AI_SERVICE_SECRET;

  try {
    await assert.rejects(
      () => aiClient.post("/workflow-simulations", {}),
      (error) => error.statusCode === 503 && error.message === "AI service is not configured"
    );
  } finally {
    if (previousUrl === undefined) delete process.env.AI_SERVICE_URL;
    else process.env.AI_SERVICE_URL = previousUrl;
    if (previousSecret === undefined) delete process.env.AI_SERVICE_SECRET;
    else process.env.AI_SERVICE_SECRET = previousSecret;
  }
});
