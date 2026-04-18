import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { parse as parseYaml } from "yaml";
import { z } from "zod";
import { executeRequest, buildUrl } from "../http/client.js";
import { interpolateString, interpolateValue, type VariableContext } from "../http/interpolation.js";
import { captureVariables } from "../http/capture.js";

const setupStepSchema = z.object({
  name: z.string().min(1),
  method: z.string().min(1),
  path: z.string().min(1),
  headers: z.record(z.string()).optional(),
  body: z.unknown().optional(),
  capture: z.record(z.string()).optional(),
});

const setupFileSchema = z.object({
  steps: z.array(setupStepSchema).min(1),
});

export type SetupStep = z.infer<typeof setupStepSchema>;

export function loadSetupFile(projectDir: string): SetupStep[] | null {
  const setupPath = resolve(projectDir, "setup.yaml");
  if (!existsSync(setupPath)) return null;

  const raw = readFileSync(setupPath, "utf-8");
  const parsed = parseYaml(raw);
  const result = setupFileSchema.safeParse(parsed);

  if (!result.success) {
    const issues = result.error.issues
      .map((i) => `  - ${i.path.join(".")}: ${i.message}`)
      .join("\n");
    throw new Error(`Invalid setup.yaml:\n${issues}`);
  }

  return result.data.steps;
}

export async function executeSharedSetup(
  steps: SetupStep[],
  baseUrl: string
): Promise<VariableContext> {
  let ctx: VariableContext = {};

  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    const url = buildUrl(baseUrl, interpolateString(step.path, ctx));
    const headers = step.headers
      ? (interpolateValue(step.headers, ctx) as Record<string, string>)
      : undefined;
    const body = step.body ? interpolateValue(step.body, ctx) : undefined;

    let response;
    try {
      response = await executeRequest({ method: step.method, url, headers, body });
    } catch (err) {
      throw new Error(
        `Shared setup step ${i + 1} ("${step.name}") failed: ${(err as Error).message}`
      );
    }

    if (response.status < 200 || response.status >= 300) {
      throw new Error(
        `Shared setup step ${i + 1} ("${step.name}") returned status ${response.status}`
      );
    }

    if (step.capture) {
      try {
        ctx = captureVariables(step.capture, response, ctx);
      } catch (err) {
        throw new Error(
          `Shared setup step ${i + 1} ("${step.name}") capture failed: ${(err as Error).message}`
        );
      }
    }
  }

  return ctx;
}
