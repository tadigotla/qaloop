## Context

The QA system has two agents: Designer (generates scenarios) and Runner (executes them). After 8 improvement iterations, the Designer's SKILL.md has ~200 lines of rules like "verify field names against schema," "check permissions before 403 scenarios," "read route handlers for response shapes." The LLM follows most rules most of the time, but misses some every run — producing false positives that a human QA engineer has to catch.

The pattern is identical to software development: you don't ask developers to memorize coding standards — you build linters. We need a linter for scenarios.

## Goals / Non-Goals

**Goals:**
- Deterministic verification of scenario YAML files against the target project's codebase
- Catch the categories of errors that have historically caused false positives: wrong field names, missing required fields, wrong casing, incorrect permission assumptions
- Designer runs the verifier and fixes issues before proposing
- Clear, actionable error messages that tell the Designer exactly what to fix

**Non-Goals:**
- Replacing the Designer's reasoning about *what* to test (the verifier only checks *mechanical accuracy*)
- Supporting non-Zod schema frameworks (Zod-specific parsing for v1; extensible later)
- Verifying assertion logic correctness (e.g., whether `equals: 200` is the right expected value)
- Verifying response shapes with 100% accuracy (route handlers have complex branching; best-effort extraction)

## Decisions

### 1. Five verification checks

```
verify-scenario <project> <scenario.yaml>
    │
    ├── 1. ENDPOINT CHECK
    │   Grep route files for: app.<method>('<path>'
    │   Verify action endpoint exists
    │   Verify each precondition endpoint exists
    │   → FAIL: "Endpoint POST /api/v1/auth/register not found in route files"
    │
    ├── 2. REQUEST BODY CHECK
    │   For action + each precondition with a body:
    │   Find the Zod schema for that endpoint
    │   Compare scenario body fields against schema fields
    │   → FAIL: "Field 'role' not in registerSchema (has: email, password, firstName, lastName)"
    │   → FAIL: "Missing required field 'city' from createPropertySchema"
    │   → WARN: "Field uses snake_case 'entity_type' but schema has 'entityType'"
    │
    ├── 3. RESPONSE ASSERTION CHECK
    │   For each body assertion:
    │   Find the route handler's reply.send() or return statement
    │   Extract the response object's field names
    │   Compare assertion path against response fields
    │   → FAIL: "Assertion path 'uploadUrl' not found; handler sends: document_id, upload_url, expires_in_seconds"
    │   → WARN: "Could not parse handler response (complex branching)"
    │
    ├── 4. PERMISSION CHECK (for 403 scenarios only)
    │   Read the route's requirePermission() guard
    │   Read the role seed data
    │   Check if the scenario's auth user has the permission
    │   → FAIL: "Role 'maintenance_staff' HAS 'purchase_requisitions:create' — 403 will not occur"
    │
    └── 5. IDEMPOTENCY CHECK
        For fields that look like unique identifiers (email, code):
        Check if they use {{_timestamp}} or similar uniqueness strategy
        → WARN: "Field 'code' has static value 'PRJ-QA' — may fail on repeat runs. Use {{_timestamp}}"
```

### 2. Schema extraction approach

The verifier parses Zod schema files using **regex-based extraction**, not full TypeScript AST parsing. This is simpler and sufficient for the patterns used in Example and similar projects:

```typescript
// Parse: z.object({ fieldName: z.string().min(1), optField: z.string().optional() }).strict()
// Extract: { fieldName: { required: true }, optField: { required: false } }
```

Patterns to match:
- Field declarations: `fieldName: z.string()`, `fieldName: z.number()`, `fieldName: z.enum([...])`
- Required: field without `.optional()` or `.nullable().optional()`
- Optional: field with `.optional()`
- Schema name: `export const fooSchema = z.object({`

**Why regex, not AST:** Zod schemas in practice follow a consistent pattern. Regex handles 95%+ of cases. AST parsing (via TypeScript compiler API) is heavyweight and over-engineered for v1.

### 3. Response field extraction

The verifier reads the route handler and greps for `reply.send(`, `reply.code(...).send(`, or `return reply.send(` patterns. It extracts the object literal's top-level keys.

This is **best-effort** — handlers with complex branching, variables, or spread operators won't be fully parsed. In those cases, the verifier emits a WARN ("could not parse response") rather than a false FAIL.

### 4. Schema-to-endpoint mapping

The verifier needs to know which schema applies to which endpoint. It discovers this by:
1. Reading the route handler file
2. Finding `parseBody(someSchema, req.body, reply)` near the endpoint declaration
3. Mapping `someSchema` to the imported schema name
4. Looking up the schema in the co-located `schemas.ts` file

### 5. Output format

```
$ npx tsx src/cli/verify-scenario.ts example scenario.yaml

✓ Endpoint: POST /api/v1/documents/upload-url exists
✓ Request body: all fields match uploadUrlSchema
✗ Response: assertion path 'uploadUrl' not found; handler sends: document_id, upload_url, expires_in_seconds
✓ Permission: N/A (not a 403 scenario)
✓ Idempotency: no unique-constrained fields

RESULT: FAIL (1 error, 0 warnings)
```

Exit codes:
- `0`: all checks pass
- `1`: one or more checks failed
- `2`: verifier-level error (can't read files, invalid scenario)

### 6. Designer integration

The Designer SKILL.md adds a verification step after generating each scenario:

```
Step 6b. Verify each scenario
  For each generated scenario:
    npx tsx src/cli/verify-scenario.ts <project> <scenario-file>
    If FAIL: fix the issue and re-verify
    If all pass: proceed to write design summary
```

This is the key shift: the Designer still uses its judgment for what to test, but the verifier catches mechanical errors before scenarios reach the human reviewer.

## Risks / Trade-offs

**[Regex parsing is fragile] → Good enough for v1**
Zod schemas follow consistent patterns. Regex handles them. If a project uses exotic schema patterns, the verifier emits WARN instead of FAIL. No false failures from parser limitations.

**[Response extraction is best-effort] → WARN, not FAIL**
Complex handlers can't be fully parsed. The verifier says "could not parse response" and the Designer falls back to manual verification. Better than no check at all.

**[Adds a build step to scenario generation] → Worth the cost**
Each `verify-scenario` call takes <100ms (file reads + regex). For 10 scenarios, that's <1 second. The time saved from not debugging false positives is orders of magnitude larger.

**[Zod-specific] → Covers our needs**
Example uses Zod. If a future project uses Joi or class-validator, we'd need to extend the parser. For now, Zod-only is fine.
