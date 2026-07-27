import assert from "node:assert/strict";
import test from "node:test";
import { CASE_PACKAGES } from "../lib/cases";
import { validateCasePackage } from "../packages/shared/src/index";

test("ships six valid, data-driven Case Package v2 files", () => {
  assert.equal(CASE_PACKAGES.length, 6);
  for (const packageData of CASE_PACKAGES) {
    const report = validateCasePackage(packageData);
    assert.equal(
      report.valid,
      true,
      `${packageData.id}: ${report.issues.map((issue) => `${issue.code} ${issue.message}`).join("; ")}`,
    );
    assert.equal(packageData.schemaVersion, "2.0");
    assert.equal(packageData.status, "PUBLISHED");
    assert.ok(packageData.characters.length >= 4 && packageData.characters.length <= 6);
    assert.ok(packageData.evidence.length >= 15 && packageData.evidence.length <= 20);
    assert.equal(packageData.characters.filter((character) => character.isMurderer).length, 1);
  }
});

test("catalog includes authored cases at every MVP difficulty", () => {
  const difficulties = new Set(CASE_PACKAGES.map((packageData) => packageData.difficulty));
  assert.ok(difficulties.has("EASY"));
  assert.ok(difficulties.has("MEDIUM"));
  assert.ok(difficulties.has("HARD"));
});

test("validator rejects a dangling rule reference", () => {
  const invalid = structuredClone(CASE_PACKAGES[0]);
  invalid.rules.push({
    id: "invalid-location-rule",
    when: [],
    then: [{ type: "UNLOCK_LOCATION", locationId: "missing-location" }],
    priority: 0,
    once: true,
  });
  const report = validateCasePackage(invalid);
  assert.equal(report.valid, false);
  assert.ok(report.issues.some((issue) => issue.code === "RULE_LOCATION"));
});
