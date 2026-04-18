import type { ScenarioResult } from "../scenario/executor.js";

export interface CoverageScenarioEntry {
  id: string;
  status: string;
  last_result: string;
  last_run_at: string;
}

export interface CoverageSpecEntry {
  requirement: string;
  scenarios: CoverageScenarioEntry[];
  coverage: "covered" | "partial" | "gap";
}

export interface CoverageState {
  project: string;
  updated_at: string;
  specs: Record<string, CoverageSpecEntry>;
}

export function buildCoverageState(
  projectName: string,
  results: ScenarioResult[]
): CoverageState {
  const now = new Date().toISOString();
  const specs: Record<string, CoverageSpecEntry> = {};

  for (const r of results) {
    if (!specs[r.spec_ref]) {
      specs[r.spec_ref] = {
        requirement: r.spec_requirement,
        scenarios: [],
        coverage: "gap",
      };
    }

    specs[r.spec_ref].scenarios.push({
      id: r.scenario_id,
      status: "approved",
      last_result: r.status,
      last_run_at: now,
    });
  }

  // Compute coverage per spec
  for (const entry of Object.values(specs)) {
    const allPass = entry.scenarios.every((s) => s.last_result === "pass");
    const anyPass = entry.scenarios.some((s) => s.last_result === "pass");
    entry.coverage = allPass ? "covered" : anyPass ? "partial" : "failing";
  }

  return {
    project: projectName,
    updated_at: now,
    specs,
  };
}
