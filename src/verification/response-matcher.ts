import { readFileSync } from "node:fs";

export interface ResponseCheckResult {
  passed: boolean;
  errors: string[];
  warnings: string[];
  responseFields?: string[];
}

/**
 * Extract response field names from a route handler by finding reply.send({...}) patterns.
 * Best-effort — complex handlers may not be parseable.
 */
export function extractResponseFields(
  method: string,
  path: string,
  routeFiles: string[]
): { fields: string[] | null; warning?: string } {
  const pathOnly = path.split("?")[0];
  const pathPattern = pathOnly.replace(/\{\{[^}]+\}\}/g, ":[^/'\"]+");
  const endpointRe = new RegExp(
    `app\\.${method.toLowerCase()}\\(\\s*['"]${pathPattern}['"]`
  );

  for (const routeFile of routeFiles) {
    const content = readFileSync(routeFile, "utf-8");
    if (!endpointRe.test(content)) continue;

    const lines = content.split("\n");
    let foundEndpoint = false;
    let braceDepth = 0;
    let inHandler = false;
    const allResponseFields: string[][] = [];
    let hasVariableSend = false;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      if (endpointRe.test(line)) {
        foundEndpoint = true;
        inHandler = true;
        braceDepth = 0;
      }

      if (inHandler) {
        braceDepth += (line.match(/\{/g) || []).length;
        braceDepth -= (line.match(/\}/g) || []).length;

        // Look for reply.send({ ... }) or reply.code(...).send({ ... })
        const sendMatch = line.match(/\.send\(\s*\{/);
        if (sendMatch) {
          const fields = extractObjectFields(lines, i);
          if (fields && fields.length > 0) {
            allResponseFields.push(fields);
          }
        }

        // Look for return reply.send(variable)
        const sendVarMatch = line.match(/\.send\(\s*(\w+)\s*\)/);
        if (sendVarMatch && !line.includes(".send({")) {
          hasVariableSend = true;
        }

        // Stop at next endpoint
        if (
          foundEndpoint &&
          i > 0 &&
          /app\.(get|post|put|patch|delete)\(/.test(line) &&
          !endpointRe.test(line)
        ) {
          break;
        }
      }
    }

    if (foundEndpoint) {
      if (allResponseFields.length > 0) {
        // Merge all response field sets — assertion can match any branch
        const merged = [...new Set(allResponseFields.flat())];
        return { fields: merged };
      }
      if (hasVariableSend) {
        return { fields: null, warning: "Handler sends a variable — cannot verify response fields" };
      }
      return { fields: null, warning: "Could not parse handler response" };
    }
  }

  return { fields: null, warning: "Endpoint not found in route files" };
}

/**
 * Extract field names from an inline object literal starting at the send line.
 */
function extractObjectFields(lines: string[], startLine: number): string[] | null {
  // Collect lines until we find the closing of the send({...})
  let text = "";
  let depth = 0;
  let started = false;

  for (let i = startLine; i < Math.min(startLine + 20, lines.length); i++) {
    text += lines[i] + "\n";
    for (const ch of lines[i]) {
      if (ch === "{") {
        if (started) depth++;
        else { started = true; depth = 1; }
      }
      if (ch === "}" && started) {
        depth--;
        if (depth === 0) {
          // Extract keys from the object
          return extractKeysFromObjectLiteral(text);
        }
      }
    }
  }

  return null;
}

/**
 * Extract top-level keys from a JavaScript object literal string.
 */
function extractKeysFromObjectLiteral(text: string): string[] {
  const keys: string[] = [];
  // Match patterns like: key: value, key, or ...spread
  const keyRe = /(?:^|[,{\n])\s*(\w+)\s*(?::|,|\}|\n)/gm;
  let match;
  while ((match = keyRe.exec(text)) !== null) {
    const key = match[1];
    // Filter out common non-key words
    if (!["const", "let", "var", "return", "async", "await", "if", "else", "true", "false", "null", "reply", "send", "code"].includes(key)) {
      keys.push(key);
    }
  }
  return [...new Set(keys)];
}

/**
 * Try to find a variable's field names by looking at its assignment above the send line.
 */
function findVariableFields(
  lines: string[],
  sendLine: number,
  varName: string
): string[] | null {
  // Look backwards for: const varName = { ... } or const [varName] = await db...returning()
  for (let i = sendLine - 1; i >= Math.max(0, sendLine - 30); i--) {
    if (lines[i].includes(`${varName}`) && lines[i].includes("{")) {
      const fields = extractObjectFields(lines, i);
      if (fields && fields.length > 0) return fields;
    }
  }
  return null;
}

/**
 * Check scenario assertion paths against extracted response fields.
 */
export function checkAssertionsAgainstResponse(
  assertionPaths: string[],
  responseFields: string[]
): ResponseCheckResult {
  const errors: string[] = [];

  for (const path of assertionPaths) {
    // Only check top-level field (first segment of dot path)
    const topLevel = path.split(".")[0];
    if (!responseFields.includes(topLevel)) {
      // Check case-insensitive
      const normalized = topLevel.toLowerCase().replace(/_/g, "");
      const match = responseFields.find(
        (f) => f.toLowerCase().replace(/_/g, "") === normalized
      );
      if (match) {
        errors.push(
          `Assertion path '${topLevel}' has wrong casing — response has '${match}'`
        );
      } else {
        errors.push(
          `Assertion path '${topLevel}' not found in response; handler sends: ${responseFields.join(", ")}`
        );
      }
    }
  }

  return {
    passed: errors.length === 0,
    errors,
    warnings: [],
    responseFields,
  };
}
