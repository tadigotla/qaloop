import { loadProjectConfig } from "../config/loader.js";

const projectName = process.argv[2];

if (!projectName) {
  console.error("Usage: validate-config <project-name>");
  process.exit(1);
}

try {
  const config = loadProjectConfig(projectName);
  console.log(JSON.stringify(config, null, 2));
} catch (err) {
  console.error((err as Error).message);
  process.exit(1);
}
