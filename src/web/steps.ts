import type { Page } from "playwright";
import type { AssertionResult } from "../assertions/engine.js";
import type { WebStep } from "../scenario/schema.js";
import { interpolateString, type VariableContext } from "../http/interpolation.js";
import { evaluateWebAssertion } from "./assertions.js";

const DEFAULT_TIMEOUT = 5000;

export interface StepResult {
  ok: boolean;
  error?: string;
  assertions?: AssertionResult[];
}

function interpolateStepValue(value: string, ctx: VariableContext): string {
  return interpolateString(value, ctx);
}

export async function executeStep(
  step: WebStep,
  page: Page,
  baseUrl: string,
  ctx: VariableContext,
  timeout: number = DEFAULT_TIMEOUT
): Promise<StepResult> {
  try {
    if ("goto" in step) {
      const path = interpolateStepValue(step.goto, ctx);
      const url = path.startsWith("http") ? path : `${baseUrl.replace(/\/+$/, "")}${path.startsWith("/") ? path : "/" + path}`;
      await page.goto(url, { timeout, waitUntil: "domcontentloaded" });
      return { ok: true };
    }

    if ("click" in step) {
      const selector = interpolateStepValue(step.click, ctx);
      await page.click(selector, { timeout });
      return { ok: true };
    }

    if ("type" in step) {
      const selector = interpolateStepValue(step.type.selector, ctx);
      const text = interpolateStepValue(step.type.text, ctx);
      await page.type(selector, text, { timeout });
      return { ok: true };
    }

    if ("fill" in step) {
      const selector = interpolateStepValue(step.fill.selector, ctx);
      const value = interpolateStepValue(step.fill.value, ctx);
      await page.fill(selector, value, { timeout });
      return { ok: true };
    }

    if ("submit" in step) {
      const selector = interpolateStepValue(step.submit, ctx);
      await page.$eval(selector, (form: Element) => (form as HTMLFormElement).submit());
      return { ok: true };
    }

    if ("waitFor" in step) {
      const selector = interpolateStepValue(step.waitFor, ctx);
      await page.waitForSelector(selector, { timeout });
      return { ok: true };
    }

    if ("wait" in step) {
      await page.waitForTimeout(step.wait);
      return { ok: true };
    }

    if ("assert" in step) {
      const result = await evaluateWebAssertion(step.assert, page);
      return {
        ok: result.passed,
        assertions: [result],
        error: result.passed ? undefined : result.description,
      };
    }

    return { ok: false, error: "Unknown step type" };
  } catch (err) {
    return { ok: false, error: (err as Error).message };
  }
}
