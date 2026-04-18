import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { writeFileSync, mkdirSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { stringify as yamlStringify } from "yaml";
import { loadProjectConfig } from "./loader.js";

const testProjectDir = resolve("projects", "_test-project");
const configPath = resolve(testProjectDir, "config.yaml");

const validConfig = {
  name: "test-project",
  repo_path: "/tmp/test-project",
  openspec_path: "openspec/",
  kind: "api",
  app: {
    start_command: "npm run dev",
    ready_check: {
      type: "http",
      url: "http://localhost:3000/health",
    },
  },
  base_url: "http://localhost:3000",
};

beforeEach(() => {
  mkdirSync(testProjectDir, { recursive: true });
});

afterEach(() => {
  rmSync(testProjectDir, { recursive: true, force: true });
});

describe("loadProjectConfig", () => {
  it("loads a valid config with defaults applied", () => {
    writeFileSync(configPath, yamlStringify(validConfig));
    const config = loadProjectConfig("_test-project");

    expect(config.name).toBe("test-project");
    expect(config.kind).toBe("api");
    expect(config.app.working_dir).toBe(".");
    expect(config.app.ready_check.timeout_seconds).toBe(30);
    expect(config.app.stop_command).toBeNull();
    expect(config.runner.on_failure).toBe("continue");
    expect(config.runner.parallel).toBe(false);
    expect(config.runner.timeout_per_scenario_seconds).toBe(60);
  });

  it("throws on missing required field", () => {
    const { base_url, ...incomplete } = validConfig;
    writeFileSync(configPath, yamlStringify(incomplete));

    expect(() => loadProjectConfig("_test-project")).toThrow("base_url");
  });

  it("throws on invalid kind", () => {
    writeFileSync(
      configPath,
      yamlStringify({ ...validConfig, kind: "web" })
    );

    expect(() => loadProjectConfig("_test-project")).toThrow("Phase 1");
  });

  it("throws when project does not exist", () => {
    expect(() => loadProjectConfig("nonexistent")).toThrow("not found");
  });

  it("loads config with codebase section", () => {
    writeFileSync(
      configPath,
      yamlStringify({
        ...validConfig,
        codebase: {
          routes_glob: "src/routes/**/*.ts",
          tests_glob: "src/test/**/*.ts",
        },
      })
    );
    const config = loadProjectConfig("_test-project");
    expect(config.codebase?.routes_glob).toBe("src/routes/**/*.ts");
    expect(config.codebase?.tests_glob).toBe("src/test/**/*.ts");
  });

  it("loads config without codebase section", () => {
    writeFileSync(configPath, yamlStringify(validConfig));
    const config = loadProjectConfig("_test-project");
    expect(config.codebase).toBeUndefined();
  });
});
