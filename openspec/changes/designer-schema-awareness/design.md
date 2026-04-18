## Context

The Designer's codebase reconnaissance currently has two focuses:
1. **Route files** → endpoint paths, HTTP methods, middleware
2. **Test files** → response shapes, auth patterns

It's missing a third: **request body schemas**. In Fastify+Zod projects like Example, the Zod schemas (`schemas.ts`) define the exact field names, types, and casing the API accepts. The Designer doesn't read these, so it invents field names from spec text — often wrong (camelCase vs snake_case, nonexistent fields).

## Goals / Non-Goals

**Goals:**
- Designer reads request body schemas (Zod definitions) during reconnaissance
- Designer reads test request bodies as examples of correct field names
- Designer never guesses field names in request bodies

**Non-Goals:**
- Building a schema parser (the LLM reads the source, no tooling needed)
- Supporting non-Zod schema formats (future concern)
- Fixing the 3 currently failing scenarios (separate task — this change prevents future failures)

## Decisions

### 1. Add schema reading to reconnaissance step 4b

After grepping for route declarations (`app.post(`), the Designer should also grep for:
- Schema imports: `import.*Schema`, `import.*schema`
- Schema definitions: `z.object(`, `z.string(`, `.strip()`, `.strict()`

Then read the schema files to extract field names, types, and required/optional status.

**Why alongside route reading, not separate:** The schemas are typically in the same directory as routes (`src/routes/approval-rules/schemas.ts` next to `index.ts`). Reading them in the same pass is natural.

### 2. Prioritize test request bodies over spec text

When building a scenario's `body:` section, the Designer should look for the field names in this priority order:

1. **Zod schema** (authoritative — exact field names, casing, required/optional)
2. **Test request body** (proven to work — exact values that pass validation)
3. **Spec text** (last resort — may use different naming conventions)

If only spec text is available, the Designer flags the scenario with `designer_notes` explaining the uncertainty.

### 3. Quality checklist addition

Add to the existing quality checklist:
- Request body field names verified against schema or test file
- Required fields are present
- No extra fields that the schema would strip/reject

## Risks / Trade-offs

**[Token cost] → Minimal**
Schema files are small (5-20 lines). The Designer already reads route and test files; adding schema files is marginal.

**[Framework-specific patterns] → LLM handles it**
Different frameworks use different schema libraries (Zod, Joi, Yup, class-validator). Since the LLM reads raw source, it handles any pattern. The instructions use Zod as the example but apply broadly.
