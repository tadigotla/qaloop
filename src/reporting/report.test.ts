import { describe, it, expect } from "vitest";
import { generateMarkdownReport, computeSpecCoverage } from "./report.js";
import type { ScenarioResult } from "../scenario/executor.js";

function makeResult(
  overrides: Partial<ScenarioResult> = {}
): ScenarioResult {
  return {
    scenario_id: "test--basic",
    spec_ref: "openspec/specs/test/spec.md#basic",
    spec_requirement: "Test requirement",
    status: "pass",
    assertions: [
      { passed: true, description: "status == 200", actual: 200, expected: 200 },
    ],
    duration_ms: 100,
    ...overrides,
  };
}

describe("generateMarkdownReport", () => {
  it("includes summary counts", () => {
    const results = [
      makeResult({ status: "pass" }),
      makeResult({ scenario_id: "test--fail", status: "fail" }),
      makeResult({ scenario_id: "test--blocked", status: "blocked", error: "setup failed" }),
    ];
    const report = generateMarkdownReport("test-project", results, new Date(), 1000);

    expect(report).toContain("| 1 | 1 | 1 | 0 | 3 |");
    expect(report).toContain("[PASS] test--basic");
    expect(report).toContain("[FAIL] test--fail");
    expect(report).toContain("[BLOCKED] test--blocked");
  });

  it("includes failure details", () => {
    const results = [
      makeResult({
        status: "fail",
        assertions: [
          { passed: false, description: "status == 200", actual: 404, expected: 200 },
        ],
      }),
    ];
    const report = generateMarkdownReport("test-project", results, new Date(), 500);

    expect(report).toContain("FAIL");
    expect(report).toContain("404");
  });
});

describe("computeSpecCoverage", () => {
  it("marks covered when all pass", () => {
    const results = [makeResult({ status: "pass" })];
    const coverage = computeSpecCoverage(results);
    expect(coverage["openspec/specs/test/spec.md#basic"].status).toBe("covered");
  });

  it("marks partial when mixed results", () => {
    const results = [
      makeResult({ status: "pass" }),
      makeResult({ scenario_id: "test--other", status: "fail" }),
    ];
    const coverage = computeSpecCoverage(results);
    expect(coverage["openspec/specs/test/spec.md#basic"].status).toBe("partial");
  });

  it("marks failing when scenarios exist but none pass", () => {
    const results = [makeResult({ status: "fail" })];
    const coverage = computeSpecCoverage(results);
    expect(coverage["openspec/specs/test/spec.md#basic"].status).toBe("failing");
  });
});
