import { z } from "zod";

export const readyCheckSchema = z.object({
  type: z.literal("http"),
  url: z.string().url(),
  timeout_seconds: z.number().positive().default(30),
});

export const appSchema = z.object({
  start_command: z.string().min(1),
  working_dir: z.string().default("."),
  ready_check: readyCheckSchema,
  stop_command: z.string().nullable().default(null),
});

export const setupSchema = z
  .object({
    env_file: z.string().optional(),
    seed_command: z.string().optional(),
    teardown_command: z.string().nullable().optional(),
  })
  .optional();

export const runnerSchema = z.object({
  on_failure: z.enum(["continue", "stop"]).default("continue"),
  parallel: z.literal(false).default(false),
  timeout_per_scenario_seconds: z.number().positive().default(60),
});

export const codebaseSchema = z
  .object({
    routes_glob: z.string().optional(),
    tests_glob: z.string().optional(),
    permissions_path: z.string().optional(),
    config_glob: z.string().optional(),
  })
  .optional();

export const projectConfigSchema = z.object({
  name: z.string().min(1),
  repo_path: z.string().min(1),
  openspec_path: z.string().min(1),
  kind: z.literal("api", {
    errorMap: () => ({
      message: "Only 'api' is supported in Phase 1. 'web' support is planned for Phase 3.",
    }),
  }),
  app: appSchema,
  base_url: z.string().url(),
  setup: setupSchema,
  runner: runnerSchema.default({}),
  codebase: codebaseSchema,
});

export type ProjectConfig = z.infer<typeof projectConfigSchema>;
