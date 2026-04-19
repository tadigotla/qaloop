import { loadProjectConfig } from "../config/loader.js";
import { loadScenario } from "../scenario/executor.js";
import { executeWebScenario } from "../web/executor.js";
import type { VariableContext } from "../http/interpolation.js";

const args = process.argv.slice(2);
const projectName = args[0];
const scenarioFile = args[1];

if (!projectName || !scenarioFile) {
  console.error("Usage: run-web-scenario <project-name> <scenario-file> [--context '<json>'] [--headed]");
  process.exit(1);
}

let initialContext: VariableContext = {};
const contextIdx = args.indexOf("--context");
if (contextIdx !== -1 && args[contextIdx + 1]) {
  try {
    initialContext = JSON.parse(args[contextIdx + 1]);
  } catch {
    console.error("Invalid --context JSON");
    process.exit(1);
  }
}

const headed = args.includes("--headed");

try {
  const config = loadProjectConfig(projectName);
  const scenario = loadScenario(scenarioFile);
  const result = await executeWebScenario(
    scenario,
    config.base_url,
    config.runner.timeout_per_scenario_seconds * 1000,
    initialContext,
    headed
  );
  console.log(JSON.stringify(result, null, 2));
  process.exit(result.status === "pass" ? 0 : 1);
} catch (err) {
  console.log(JSON.stringify({
    scenario_id: scenarioFile,
    spec_ref: "unknown",
    spec_requirement: "unknown",
    status: "error",
    assertions: [],
    error: (err as Error).message,
    duration_ms: 0,
  }));
  process.exit(2);
}
