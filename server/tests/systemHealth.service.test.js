import assert from "node:assert/strict";
import test from "node:test";
import systemHealthService from "../services/systemHealth.service.js";

test("system health reports missing local dependencies without throwing", async () => {
  const previousUrl = process.env.AI_SERVICE_URL;
  delete process.env.AI_SERVICE_URL;

  try {
    const result = await systemHealthService.getStatus();
    assert.equal(result.status, "degraded");
    assert.equal(result.services.api, "ok");
    assert.equal(result.services.database, "unavailable");
    assert.equal(result.services.ai, "not-configured");
  } finally {
    if (previousUrl === undefined) delete process.env.AI_SERVICE_URL;
    else process.env.AI_SERVICE_URL = previousUrl;
  }
});
