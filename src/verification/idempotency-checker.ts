export interface IdempotencyCheckResult {
  passed: boolean;
  warnings: string[];
}

const UNIQUE_FIELD_PATTERNS = [
  "email",
  "code",
  "name", // only if creating — not for queries
  "slug",
  "username",
  "contactEmail",
];

/**
 * Check if fields that look unique-constrained use {{_timestamp}} for idempotency.
 */
export function checkIdempotency(
  body: Record<string, unknown>,
  method: string
): IdempotencyCheckResult {
  const warnings: string[] = [];

  // Only check POST/PUT (creation endpoints)
  if (!["POST", "PUT"].includes(method.toUpperCase())) {
    return { passed: true, warnings: [] };
  }

  for (const [field, value] of Object.entries(body)) {
    if (typeof value !== "string") continue;

    const isLikelyUnique = UNIQUE_FIELD_PATTERNS.some(
      (p) => field.toLowerCase().includes(p.toLowerCase())
    );

    if (isLikelyUnique && !value.includes("{{_timestamp}}")) {
      warnings.push(
        `Field '${field}' has static value '${value}' — may fail on repeat runs. Consider using {{_timestamp}}`
      );
    }
  }

  return {
    passed: true, // warnings only, never fails
    warnings,
  };
}
