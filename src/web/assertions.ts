import type { Page } from "playwright";
import type { AssertionResult } from "../assertions/engine.js";
import type { WebAssertion } from "../scenario/schema.js";

function sanitizeActual(value: unknown): unknown {
  if (typeof value === "string") {
    const clean = value.replace(/[\x00-\x1f\x7f]/g, " ").replace(/\s+/g, " ").trim();
    return clean.length > 200 ? clean.slice(0, 200) + "…" : clean;
  }
  return value;
}

export async function evaluateWebAssertion(
  assertion: WebAssertion,
  page: Page
): Promise<AssertionResult> {
  // URL assertions (no selector needed)
  if (assertion.url !== undefined) {
    const actual = new URL(page.url()).pathname;
    return {
      passed: actual === assertion.url,
      description: `url equals "${assertion.url}"`,
      actual,
      expected: assertion.url,
    };
  }

  if (assertion.url_contains !== undefined) {
    const actual = page.url();
    return {
      passed: actual.includes(assertion.url_contains),
      description: `url contains "${assertion.url_contains}"`,
      actual,
      expected: assertion.url_contains,
    };
  }

  // Selector-based assertions
  const selector = assertion.selector!;

  if (assertion.exists !== undefined) {
    const element = await page.$(selector);
    const found = element !== null;
    return {
      passed: found === assertion.exists,
      description: `element '${selector}' ${assertion.exists ? "exists" : "does not exist"}`,
      actual: found,
      expected: assertion.exists,
    };
  }

  if (assertion.text_contains !== undefined) {
    const element = await page.$(selector);
    if (!element) {
      return {
        passed: false,
        description: `element '${selector}' text contains "${assertion.text_contains}"`,
        actual: "element not found",
        expected: assertion.text_contains,
      };
    }
    const text = await element.textContent() || "";
    const passes = text.includes(assertion.text_contains);
    return {
      passed: passes,
      description: `element '${selector}' text contains "${assertion.text_contains}"`,
      actual: sanitizeActual(text),
      expected: assertion.text_contains,
    };
  }

  if (assertion.count !== undefined) {
    const elements = await page.$$(selector);
    return {
      passed: elements.length === assertion.count,
      description: `element '${selector}' count == ${assertion.count}`,
      actual: elements.length,
      expected: assertion.count,
    };
  }

  if (assertion.attribute !== undefined && assertion.equals !== undefined) {
    const element = await page.$(selector);
    if (!element) {
      return {
        passed: false,
        description: `element '${selector}' attribute '${assertion.attribute}' equals "${assertion.equals}"`,
        actual: "element not found",
        expected: assertion.equals,
      };
    }
    const actual = await element.getAttribute(assertion.attribute);
    return {
      passed: actual === assertion.equals,
      description: `element '${selector}' attribute '${assertion.attribute}' equals "${assertion.equals}"`,
      actual,
      expected: assertion.equals,
    };
  }

  return {
    passed: false,
    description: "Unknown web assertion type",
    actual: undefined,
    expected: undefined,
  };
}
