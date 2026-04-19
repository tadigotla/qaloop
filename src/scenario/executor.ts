import { readFileSync } from "node:fs";
import { parse as parseYaml } from "yaml";
import { scenarioSchema, type ScenarioFile, type Precondition, type Action } from "./schema.js";
import { executeRequest, buildUrl, type HttpResponse } from "../http/client.js";
import { interpolateString, interpolateValue, type VariableContext } from "../http/interpolation.js";
import { captureVariables } from "../http/capture.js";
import { evaluateAssertion, type AssertionResult } from "../assertions/engine.js";

export type ScenarioResultStatus = "pass" | "fail" | "blocked" | "error";

export interface ScenarioResult {
  scenario_id: string;
  spec_ref: string;
  spec_requirement: string;
  status: ScenarioResultStatus;
  assertions: AssertionResult[];
  error?: string;
  duration_ms: number;
}

export function loadScenario(filePath: string): ScenarioFile {
  const raw = readFileSync(filePath, "utf-8");
  const parsed = parseYaml(raw);
  const result = scenarioSchema.safeParse(parsed);
  if (!result.success) {
    const issues = result.error.issues
      .map((i) => `  - ${i.path.join(".")}: ${i.message}`)
      .join("\n");
    throw new Error(`Invalid scenario file ${filePath}:\n${issues}`);
  }
  return result.data;
}

async function executePreconditions(
  preconditions: Precondition[],
  baseUrl: string,
  ctx: VariableContext
): Promise<{ ctx: VariableContext; blocked?: string }> {
  let current = { ...ctx };

  for (let i = 0; i < preconditions.length; i++) {
    const pre = preconditions[i];
    const url = buildUrl(baseUrl, interpolateString(pre.path, current));
    const headers = pre.headers
      ? (interpolateValue(pre.headers, current) as Record<string, string>)
      : undefined;
    const body = pre.body ? interpolateValue(pre.body, current) : undefined;

    let response: HttpResponse;
    try {
      response = await executeRequest({
        method: pre.method,
        url,
        headers,
        body,
        content_type: pre.content_type,
      });
    } catch (err) {
      return {
        ctx: current,
        blocked: `Precondition step ${i + 1} (${pre.method} ${pre.path}) failed: ${(err as Error).message}`,
      };
    }

    if (response.status < 200 || response.status >= 300) {
      return {
        ctx: current,
        blocked: `Precondition step ${i + 1} (${pre.method} ${pre.path}) returned status ${response.status}`,
      };
    }

    if (pre.capture) {
      try {
        current = captureVariables(pre.capture, response, current);
      } catch (err) {
        return {
          ctx: current,
          blocked: `Precondition step ${i + 1} capture failed: ${(err as Error).message}`,
        };
      }
    }
  }

  return { ctx: current };
}

export async function executeScenario(
  scenario: ScenarioFile,
  baseUrl: string,
  timeoutMs: number,
  initialContext: VariableContext = {}
): Promise<ScenarioResult> {
  const start = Date.now();

  const makeResult = (
    status: ScenarioResultStatus,
    assertions: AssertionResult[] = [],
    error?: string
  ): ScenarioResult => ({
    scenario_id: scenario.scenario_id,
    spec_ref: scenario.spec_ref,
    spec_requirement: scenario.spec_requirement,
    status,
    assertions,
    error,
    duration_ms: Date.now() - start,
  });

  try {
    const result = await Promise.race([
      runScenario(scenario, baseUrl, initialContext),
      new Promise<ScenarioResult>((_, reject) =>
        setTimeout(() => reject(new Error("Scenario timed out")), timeoutMs)
      ),
    ]);
    return { ...result, duration_ms: Date.now() - start };
  } catch (err) {
    return makeResult("error", [], (err as Error).message);
  }
}

async function runScenario(
  scenario: ScenarioFile,
  baseUrl: string,
  initialContext: VariableContext = {}
): Promise<ScenarioResult> {
  const makeResult = (
    status: ScenarioResultStatus,
    assertions: AssertionResult[] = [],
    error?: string
  ): ScenarioResult => ({
    scenario_id: scenario.scenario_id,
    spec_ref: scenario.spec_ref,
    spec_requirement: scenario.spec_requirement,
    status,
    assertions,
    error,
    duration_ms: 0,
  });

  let ctx: VariableContext = {
    _timestamp: Date.now().toString(),
    ...initialContext,
  };

  // Execute preconditions
  if (scenario.preconditions && scenario.preconditions.length > 0) {
    const preResult = await executePreconditions(
      scenario.preconditions,
      baseUrl,
      ctx
    );
    if (preResult.blocked) {
      return makeResult("blocked", [], preResult.blocked);
    }
    ctx = preResult.ctx;
  }

  // Execute action
  const action = scenario.action as Action;
  const url = buildUrl(baseUrl, interpolateString(action.path, ctx));
  const headers = action.headers
    ? (interpolateValue(action.headers, ctx) as Record<string, string>)
    : undefined;
  const body = action.body
    ? interpolateValue(action.body, ctx)
    : undefined;

  let response: HttpResponse;
  try {
    response = await executeRequest({
      method: action.method,
      url,
      headers,
      body,
      content_type: action.content_type,
      follow_redirects: action.follow_redirects,
    });
  } catch (err) {
    return makeResult("error", [], `Action failed: ${(err as Error).message}`);
  }

  // Store action response as _response for cleanup access
  ctx._response = response.body;

  // Evaluate assertions (interpolate expected values first)
  const assertionResults = scenario.assertions.map((a) => {
    const interpolated = { ...a };
    if (typeof interpolated.equals === "string") {
      interpolated.equals = interpolateString(interpolated.equals, ctx);
    }
    if (typeof interpolated.contains === "string") {
      interpolated.contains = interpolateString(interpolated.contains, ctx);
    }
    if (typeof interpolated.matches === "string") {
      interpolated.matches = interpolateString(interpolated.matches, ctx);
    }
    return evaluateAssertion(interpolated, response);
  });

  const allPassed = assertionResults.every((r) => r.passed);
  const result = makeResult(allPassed ? "pass" : "fail", assertionResults);

  // Execute cleanup (best-effort — failures logged, don't change result)
  if (scenario.cleanup && scenario.cleanup.length > 0) {
    for (let i = 0; i < scenario.cleanup.length; i++) {
      const step = scenario.cleanup[i];
      try {
        const cleanupUrl = buildUrl(baseUrl, interpolateString(step.path, ctx));
        const cleanupHeaders = step.headers
          ? (interpolateValue(step.headers, ctx) as Record<string, string>)
          : undefined;
        const cleanupBody = step.body
          ? interpolateValue(step.body, ctx)
          : undefined;
        await executeRequest({
          method: step.method,
          url: cleanupUrl,
          headers: cleanupHeaders,
          body: cleanupBody,
        });
      } catch (err) {
        // Log but don't change result
        console.error(`Cleanup step ${i + 1} failed: ${(err as Error).message}`);
      }
    }
  }

  return result;
}
