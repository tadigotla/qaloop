import { loadProjectConfig } from "../config/loader.js";
import { parseSpecs } from "../openspec/parser.js";

const projectName = process.argv[2];

if (!projectName) {
  console.error("Usage: parse-specs <project-name>");
  process.exit(1);
}

try {
  const config = loadProjectConfig(projectName);
  const capabilities = parseSpecs(config.repo_path, config.openspec_path);
  console.log(JSON.stringify(capabilities, null, 2));
} catch (err) {
  console.error((err as Error).message);
  process.exit(1);
}
