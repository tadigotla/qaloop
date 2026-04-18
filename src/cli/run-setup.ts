import { loadProjectConfig } from "../config/loader.js";
import { loadSetupFile, executeSharedSetup } from "../scenario/setup.js";

const projectName = process.argv[2];

if (!projectName) {
  console.error("Usage: run-setup <project-name>");
  process.exit(1);
}

try {
  const config = loadProjectConfig(projectName);
  const steps = loadSetupFile(`projects/${projectName}`);

  if (!steps) {
    console.log("{}");
    process.exit(0);
  }

  const ctx = await executeSharedSetup(steps, config.base_url);
  console.log(JSON.stringify(ctx));
} catch (err) {
  console.error((err as Error).message);
  process.exit(2);
}
