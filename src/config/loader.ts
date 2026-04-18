import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { parse as parseYaml } from "yaml";
import { projectConfigSchema, type ProjectConfig } from "./schema.js";

export function loadProjectConfig(projectName: string): ProjectConfig {
  const projectDir = resolve("projects", projectName);
  const configPath = resolve(projectDir, "config.yaml");

  if (!existsSync(configPath)) {
    throw new Error(
      `Project '${projectName}' not found. Expected config at: ${configPath}`
    );
  }

  const raw = readFileSync(configPath, "utf-8");
  const parsed = parseYaml(raw);

  const result = projectConfigSchema.safeParse(parsed);
  if (!result.success) {
    const issues = result.error.issues
      .map((i) => `  - ${i.path.join(".")}: ${i.message}`)
      .join("\n");
    throw new Error(`Invalid config for project '${projectName}':\n${issues}`);
  }

  return result.data;
}
