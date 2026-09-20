import assert from "node:assert/strict";
import test from "node:test";
import passwordService from "../services/password.service.js";

test("hashes and verifies a valid password", async () => {
  const hash = await passwordService.hash("Valid!Pass123");

  assert.notEqual(hash, "Valid!Pass123");
  assert.equal(await passwordService.compare("Valid!Pass123", hash), true);
  assert.equal(await passwordService.compare("Wrong!Pass123", hash), false);
});

test("rejects a weak password", async () => {
  await assert.rejects(() => passwordService.hash("weak"), /Password must be at least 8 characters/);
});
