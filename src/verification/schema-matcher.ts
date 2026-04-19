import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname, join } from "node:path";

export interface SchemaField {
  name: string;
  required: boolean;
}

export interface ParsedSchema {
  name: string;
  fields: SchemaField[];
  strict: boolean;
}

export interface SchemaCheckResult {
  passed: boolean;
  errors: string[];
  warnings: string[];
  schema?: string;
}

/**
 * Parse a Zod schema file and extract schema definitions.
 */
export function parseZodSchemas(content: string): ParsedSchema[] {
  const schemas: ParsedSchema[] = [];
  const schemaRe = /export\s+const\s+(\w+)\s*=\s*z\.object\(\{([\s\S]*?)\}\)\s*\.(strict|strip)\(\)/g;

  let match;
  while ((match = schemaRe.exec(content)) !== null) {
    const name = match[1];
    const body = match[2];
    const mode = match[3];

    const fields: SchemaField[] = [];
    // Match field lines — capture everything from field name to end of line
    const fieldRe = /(\w+)\s*:\s*z\..+/g;
    let fieldMatch;
    while ((fieldMatch = fieldRe.exec(body)) !== null) {
      const fieldName = fieldMatch[0].split(":")[0].trim();
      const fieldDef = fieldMatch[0];
      const isOptional = fieldDef.includes(".optional()") || fieldDef.includes(".nullable().optional()");
      const hasDefault = fieldDef.includes(".default(");
      fields.push({
        name: fieldName,
        required: !isOptional && !hasDefault,
      });
    }

    schemas.push({ name, fields, strict: mode === "strict" });
  }

  return schemas;
}

/**
 * Find which schema an endpoint uses by reading the route handler.
 */
export function findSchemaForEndpoint(
  method: string,
  path: string,
  routeFiles: string[]
): ParsedSchema | null {
  const pathOnly = path.split("?")[0];

  for (const routeFile of routeFiles) {
    const content = readFileSync(routeFile, "utf-8");

    // Check if this file has the endpoint
    const pathPattern = pathOnly.replace(/\{\{[^}]+\}\}/g, ":[^/'\"]+");
    const endpointRe = new RegExp(
      `app\\.${method.toLowerCase()}\\(\\s*['"]${pathPattern}['"]`
    );

    if (!endpointRe.test(content)) continue;

    // Find parseBody(someSchema, ...) near the endpoint
    const lines = content.split("\n");
    let foundEndpoint = false;

    for (const line of lines) {
      if (endpointRe.test(line)) {
        foundEndpoint = true;
      }
      if (foundEndpoint) {
        const parseMatch = line.match(/parseBody\((\w+),/);
        if (parseMatch) {
          const schemaName = parseMatch[1];
          // Find the schema file
          const dir = dirname(routeFile);
          const schemaFile = join(dir, "schemas.ts");
          if (existsSync(schemaFile)) {
            const schemaContent = readFileSync(schemaFile, "utf-8");
            const schemas = parseZodSchemas(schemaContent);
            return schemas.find((s) => s.name === schemaName) || null;
          }
          return null;
        }
        // Stop looking after next endpoint declaration
        if (line !== lines[0] && /app\.(get|post|put|patch|delete)\(/.test(line) && !endpointRe.test(line)) {
          break;
        }
      }
    }
  }

  return null;
}

/**
 * Compare scenario body fields against a parsed schema.
 */
export function checkBodyAgainstSchema(
  bodyFields: string[],
  schema: ParsedSchema
): SchemaCheckResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const schemaFieldNames = schema.fields.map((f) => f.name);

  // Check for extra fields and casing mismatches
  for (const field of bodyFields) {
    if (!schemaFieldNames.includes(field)) {
      const normalized = field.toLowerCase().replace(/_/g, "");
      const casingMatch = schemaFieldNames.find(
        (s) => s.toLowerCase().replace(/_/g, "") === normalized
      );
      if (casingMatch) {
        errors.push(
          `Field '${field}' has wrong casing — schema has '${casingMatch}'`
        );
      } else if (schema.strict) {
        errors.push(`Field '${field}' not in ${schema.name} (strict schema rejects unknown fields)`);
      } else {
        warnings.push(`Field '${field}' not in ${schema.name} (will be stripped)`);
      }
    }
  }

  // Check for missing required fields
  for (const schemaField of schema.fields) {
    if (schemaField.required && !bodyFields.includes(schemaField.name)) {
      const normalized = schemaField.name.toLowerCase().replace(/_/g, "");
      const casingMatch = bodyFields.find((f) => f.toLowerCase().replace(/_/g, "") === normalized);
      if (!casingMatch) {
        errors.push(
          `Missing required field '${schemaField.name}' from ${schema.name}`
        );
      }
    }
  }

  return {
    passed: errors.length === 0,
    errors,
    warnings,
    schema: schema.name,
  };
}

/**
 * Extract top-level field names from a scenario body object.
 */
export function extractBodyFields(body: unknown): string[] {
  if (body && typeof body === "object" && !Array.isArray(body)) {
    return Object.keys(body as Record<string, unknown>);
  }
  return [];
}
