import type { HttpResponse } from "../http/client.js";
import { resolvePath } from "./path.js";

const MAX_ACTUAL_LENGTH = 200;

/**
 * Sanitize a value for safe JSON serialization in assertion results.
 * Truncates long strings and strips control characters.
 */
function sanitizeActual(value: unknown): unknown {
  if (typeof value === "string" && value.length > MAX_ACTUAL_LENGTH) {
    return value.slice(0, MAX_ACTUAL_LENGTH).replace(/[\x00-\x1f\x7f]/g, " ") + "…";
  }
  if (typeof value === "string") {
    return value.replace(/[\x00-\x1f\x7f]/g, " ");
  }
  return value;
}

export interface Assertion {
  check: "status" | "body" | "header";
  expected?: number;
  path?: string;
  equals?: unknown;
  exists?: boolean;
  contains?: string;
  count?: number;
  matches?: string;
  name?: string;
}

export interface AssertionResult {
  passed: boolean;
  description: string;
  actual: unknown;
  expected: unknown;
}

export function evaluateAssertion(
  assertion: Assertion,
  response: HttpResponse
): AssertionResult {
  switch (assertion.check) {
    case "status":
      return evaluateStatus(assertion, response);
    case "body":
      return evaluateBody(assertion, response);
    case "header":
      return evaluateHeader(assertion, response);
    default:
      return {
        passed: false,
        description: `Unknown check type: ${assertion.check}`,
        actual: undefined,
        expected: undefined,
      };
  }
}

function evaluateStatus(
  assertion: Assertion,
  response: HttpResponse
): AssertionResult {
  const expected = assertion.expected!;
  return {
    passed: response.status === expected,
    description: `status == ${expected}`,
    actual: response.status,
    expected,
  };
}

function evaluateBody(
  assertion: Assertion,
  response: HttpResponse
): AssertionResult {
  const path = assertion.path!;
  const actual = resolvePath(response.body, path);

  if (assertion.equals !== undefined) {
    return {
      passed: actual === assertion.equals,
      description: `body.${path} equals ${JSON.stringify(assertion.equals)}`,
      actual: sanitizeActual(actual),
      expected: assertion.equals,
    };
  }

  if (assertion.exists !== undefined) {
    const found = actual !== undefined;
    return {
      passed: found === assertion.exists,
      description: `body.${path} ${assertion.exists ? "exists" : "does not exist"}`,
      actual: found,
      expected: assertion.exists,
    };
  }

  if (assertion.contains !== undefined) {
    const passes =
      typeof actual === "string" && actual.includes(assertion.contains);
    return {
      passed: passes,
      description: `body.${path} contains "${assertion.contains}"`,
      actual: sanitizeActual(actual),
      expected: assertion.contains,
    };
  }

  if (assertion.count !== undefined) {
    const actualCount = Array.isArray(actual) ? actual.length : undefined;
    return {
      passed: actualCount === assertion.count,
      description: `body.${path} count == ${assertion.count}`,
      actual: actualCount,
      expected: assertion.count,
    };
  }

  if (assertion.matches !== undefined) {
    const regex = new RegExp(assertion.matches);
    const passes = typeof actual === "string" && regex.test(actual);
    return {
      passed: passes,
      description: `body.${path} matches /${assertion.matches}/`,
      actual: sanitizeActual(actual),
      expected: assertion.matches,
    };
  }

  return {
    passed: false,
    description: `body.${path}: no check specified`,
    actual,
    expected: undefined,
  };
}

function evaluateHeader(
  assertion: Assertion,
  response: HttpResponse
): AssertionResult {
  const headerName = assertion.name!;
  const entry = Object.entries(response.headers).find(
    ([k]) => k.toLowerCase() === headerName.toLowerCase()
  );
  const actual = entry?.[1];

  if (actual === undefined) {
    return {
      passed: false,
      description: `header '${headerName}' is present`,
      actual: "header not found",
      expected: assertion.equals ?? assertion.contains,
    };
  }

  if (assertion.equals !== undefined) {
    return {
      passed: actual === assertion.equals,
      description: `header '${headerName}' equals "${assertion.equals}"`,
      actual,
      expected: assertion.equals,
    };
  }

  if (assertion.contains !== undefined) {
    return {
      passed: actual.includes(assertion.contains),
      description: `header '${headerName}' contains "${assertion.contains}"`,
      actual,
      expected: assertion.contains,
    };
  }

  return {
    passed: false,
    description: `header '${headerName}': no check specified`,
    actual,
    expected: undefined,
  };
}
