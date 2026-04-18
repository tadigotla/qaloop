import type { ScenarioResult } from "../scenario/executor.js";

export function generateMarkdownReport(
  projectName: string,
  results: ScenarioResult[],
  startTime: Date,
  durationMs: number
): string {
  const passed = results.filter((r) => r.status === "pass").length;
  const failed = results.filter((r) => r.status === "fail").length;
  const blocked = results.filter((r) => r.status === "blocked").length;
  const errored = results.filter((r) => r.status === "error").length;

  const lines: string[] = [];
  lines.push(`# QA Run Report — ${projectName}`);
  lines.push("");
  lines.push(`**Date:** ${startTime.toISOString()}`);
  lines.push(`**Duration:** ${(durationMs / 1000).toFixed(1)}s`);
  lines.push(`**Scenarios:** ${results.length}`);
  lines.push("");
  lines.push(`## Summary`);
  lines.push("");
  lines.push(
    `| Passed | Failed | Blocked | Errored | Total |`
  );
  lines.push(`|--------|--------|---------|---------|-------|`);
  lines.push(
    `| ${passed} | ${failed} | ${blocked} | ${errored} | ${results.length} |`
  );
  lines.push("");

  // Per-scenario results
  lines.push(`## Scenario Results`);
  lines.push("");

  for (const r of results) {
    const icon =
      r.status === "pass"
        ? "PASS"
        : r.status === "fail"
          ? "FAIL"
          : r.status === "blocked"
            ? "BLOCKED"
            : "ERROR";
    lines.push(`### [${icon}] ${r.scenario_id}`);
    lines.push("");
    lines.push(`- **Spec:** ${r.spec_ref}`);
    lines.push(`- **Requirement:** ${r.spec_requirement}`);
    lines.push(`- **Duration:** ${r.duration_ms}ms`);

    if (r.error) {
      lines.push(`- **Error:** ${r.error}`);
    }

    if (r.assertions.length > 0) {
      lines.push("");
      lines.push(`| Assertion | Result | Expected | Actual |`);
      lines.push(`|-----------|--------|----------|--------|`);
      for (const a of r.assertions) {
        const result = a.passed ? "PASS" : "FAIL";
        lines.push(
          `| ${a.description} | ${result} | ${formatValue(a.expected)} | ${formatValue(a.actual)} |`
        );
      }
    }
    lines.push("");
  }

  // Per-spec coverage
  const specCoverage = computeSpecCoverage(results);
  lines.push(`## Spec Coverage`);
  lines.push("");
  lines.push(`| Spec Reference | Status | Scenarios |`);
  lines.push(`|----------------|--------|-----------|`);
  for (const [specRef, coverage] of Object.entries(specCoverage)) {
    lines.push(`| ${specRef} | ${coverage.status} | ${coverage.count} |`);
  }
  lines.push("");

  return lines.join("\n");
}

function formatValue(v: unknown): string {
  if (v === undefined) return "-";
  if (typeof v === "string") return v;
  return JSON.stringify(v);
}

export interface SpecCoverageEntry {
  status: "covered" | "partial" | "failing" | "gap";
  count: number;
}

export function computeSpecCoverage(
  results: ScenarioResult[]
): Record<string, SpecCoverageEntry> {
  const bySpec = new Map<string, ScenarioResult[]>();

  for (const r of results) {
    const existing = bySpec.get(r.spec_ref) || [];
    existing.push(r);
    bySpec.set(r.spec_ref, existing);
  }

  const coverage: Record<string, SpecCoverageEntry> = {};
  for (const [specRef, specResults] of bySpec) {
    const allPass = specResults.every((r) => r.status === "pass");
    const anyPass = specResults.some((r) => r.status === "pass");
    coverage[specRef] = {
      status: allPass ? "covered" : anyPass ? "partial" : "failing",
      count: specResults.length,
    };
  }

  return coverage;
}
