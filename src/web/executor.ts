import { chromium, type Browser, type BrowserContext, type Page } from "playwright";
import type { ScenarioFile, WebAction } from "../scenario/schema.js";
import type { ScenarioResult, ScenarioResultStatus } from "../scenario/executor.js";
import type { AssertionResult } from "../assertions/engine.js";
import type { VariableContext } from "../http/interpolation.js";
import { executeRequest, buildUrl } from "../http/client.js";
import { interpolateString, interpolateValue } from "../http/interpolation.js";
import { captureVariables } from "../http/capture.js";
import { executeStep } from "./steps.js";

export async function executeWebScenario(
  scenario: ScenarioFile,
  baseUrl: string,
  timeoutMs: number,
  initialContext: VariableContext = {},
  headed: boolean = false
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

  let ctx: VariableContext = {
    _timestamp: Date.now().toString(),
    ...initialContext,
  };

  // Execute HTTP preconditions (reuse API executor logic)
  if (scenario.preconditions && scenario.preconditions.length > 0) {
    for (let i = 0; i < scenario.preconditions.length; i++) {
      const pre = scenario.preconditions[i];
      const url = buildUrl(baseUrl, interpolateString(pre.path, ctx));
      const headers = pre.headers
        ? (interpolateValue(pre.headers, ctx) as Record<string, string>)
        : undefined;
      const body = pre.body ? interpolateValue(pre.body, ctx) : undefined;

      let response;
      try {
        response = await executeRequest({ method: pre.method, url, headers, body });
      } catch (err) {
        return makeResult("blocked", [], `Precondition step ${i + 1} failed: ${(err as Error).message}`);
      }

      if (response.status < 200 || response.status >= 300) {
        return makeResult("blocked", [], `Precondition step ${i + 1} (${pre.method} ${pre.path}) returned status ${response.status}`);
      }

      if (pre.capture) {
        try {
          ctx = captureVariables(pre.capture, response, ctx);
        } catch (err) {
          return makeResult("blocked", [], `Precondition step ${i + 1} capture failed: ${(err as Error).message}`);
        }
      }
    }
  }

  // Launch browser + execute web steps
  let browser: Browser | null = null;
  let context: BrowserContext | null = null;

  try {
    browser = await chromium.launch({ headless: !headed });
    context = await browser.newContext();
    const page = await context.newPage();

    const webAction = scenario.action as WebAction;
    const allAssertions: AssertionResult[] = [];

    for (let i = 0; i < webAction.steps.length; i++) {
      const step = webAction.steps[i];
      const stepResult = await executeStep(step, page, baseUrl, ctx, timeoutMs);

      if (stepResult.assertions) {
        allAssertions.push(...stepResult.assertions);
      }

      if (!stepResult.ok) {
        const stepDesc = JSON.stringify(step).slice(0, 100);
        const result = makeResult(
          stepResult.assertions ? "fail" : "error",
          allAssertions,
          `Step ${i + 1} failed: ${stepResult.error || stepDesc}`
        );

        await context.close();
        await browser.close();

        // Execute cleanup (best-effort)
        await runCleanup(scenario, baseUrl, ctx);

        return result;
      }
    }

    await context.close();
    await browser.close();

    // Execute cleanup (best-effort)
    await runCleanup(scenario, baseUrl, ctx);

    const allPassed = allAssertions.length === 0 || allAssertions.every((a) => a.passed);
    return makeResult(allPassed ? "pass" : "fail", allAssertions);
  } catch (err) {
    if (context) await context.close().catch(() => {});
    if (browser) await browser.close().catch(() => {});
    await runCleanup(scenario, baseUrl, ctx);
    return makeResult("error", [], `Browser error: ${(err as Error).message}`);
  }
}

async function runCleanup(
  scenario: ScenarioFile,
  baseUrl: string,
  ctx: VariableContext
): Promise<void> {
  if (!scenario.cleanup || scenario.cleanup.length === 0) return;

  for (let i = 0; i < scenario.cleanup.length; i++) {
    const step = scenario.cleanup[i];
    try {
      const url = buildUrl(baseUrl, interpolateString(step.path, ctx));
      const headers = step.headers
        ? (interpolateValue(step.headers, ctx) as Record<string, string>)
        : undefined;
      const body = step.body ? interpolateValue(step.body, ctx) : undefined;
      await executeRequest({ method: step.method, url, headers, body });
    } catch {
      // best-effort
    }
  }
}
