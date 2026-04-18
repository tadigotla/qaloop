import { resolvePath } from "../assertions/path.js";

export type VariableContext = Record<string, unknown>;

const PLACEHOLDER_RE = /\{\{([\w.]+)\}\}/g;

export function interpolateString(
  template: string,
  ctx: VariableContext
): string {
  return template.replace(PLACEHOLDER_RE, (match, expr) => {
    const dotIdx = expr.indexOf(".");
    if (dotIdx === -1) {
      // Simple variable: {{admin_token}}
      if (!(expr in ctx)) {
        throw new Error(`Unresolved variable: {{${expr}}}`);
      }
      return String(ctx[expr]);
    }
    // Dot-path variable: {{_response.id}}
    const rootVar = expr.slice(0, dotIdx);
    const path = expr.slice(dotIdx + 1);
    if (!(rootVar in ctx)) {
      throw new Error(`Unresolved variable: {{${expr}}}`);
    }
    const value = resolvePath(ctx[rootVar], path);
    if (value === undefined) {
      throw new Error(`Unresolved variable: {{${expr}}}`);
    }
    return String(value);
  });
}

export function interpolateValue(value: unknown, ctx: VariableContext): unknown {
  if (typeof value === "string") {
    return interpolateString(value, ctx);
  }
  if (Array.isArray(value)) {
    return value.map((item) => interpolateValue(item, ctx));
  }
  if (value !== null && typeof value === "object") {
    const result: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      result[k] = interpolateValue(v, ctx);
    }
    return result;
  }
  return value;
}
