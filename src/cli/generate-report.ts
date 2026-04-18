import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from "node:fs";
import { resolve } from "node:path";
import { loadProjectConfig } from "../config/loader.js";
import { generateMarkdownReport } from "../reporting/report.js";
import { buildCoverageState } from "../reporting/coverage.js";
import type { ScenarioResult } from "../scenario/executor.js";

const projectName = process.argv[2];
const resultsFile = process.argv[3];

if (!projectName || !resultsFile) {
  console.error("Usage: generate-report <project-name> <results-json-file>");
  process.exit(1);
}

try {
  const config = loadProjectConfig(projectName);
  const resultsRaw = readFileSync(resultsFile, "utf-8");
  const results: ScenarioResult[] = JSON.parse(resultsRaw);

  const now = new Date();
  const totalDuration = results.reduce((s, r) => s + r.duration_ms, 0);

  // Generate markdown report
  const report = generateMarkdownReport(
    config.name,
    results,
    now,
    totalDuration
  );

  // Write timestamped report
  const reportsDir = resolve("projects", projectName, "reports");
  mkdirSync(reportsDir, { recursive: true });

  const timestamp = now.toISOString().slice(0, 16).replace("T", "-").replace(":", "");
  const reportPath = resolve(reportsDir, `${timestamp}.md`);
  writeFileSync(reportPath, report);

  // Write latest.md
  const latestPath = resolve(reportsDir, "latest.md");
  writeFileSync(latestPath, report);

  // Update coverage state
  const stateDir = resolve("projects", projectName, "state");
  mkdirSync(stateDir, { recursive: true });
  const coverageState = buildCoverageState(config.name, results);
  writeFileSync(
    resolve(stateDir, "coverage.json"),
    JSON.stringify(coverageState, null, 2)
  );

  console.log(`Report written to ${reportPath}`);
  console.log(`Coverage state updated at ${resolve(stateDir, "coverage.json")}`);
} catch (err) {
  console.error((err as Error).message);
  process.exit(1);
}
