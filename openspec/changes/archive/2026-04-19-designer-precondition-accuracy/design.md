## Context

After three iterations of Designer improvements (codebase reconnaissance, schema awareness, shared setup), the system still produces false positives. A QA engineer validated 29 scenarios and found 5 failures — all bad scenarios, zero real bugs.

The failures reveal that previous fixes were too narrow: they addressed the action endpoint but left precondition endpoints unverified, addressed field casing but not permission assumptions, and addressed response shapes but not role definitions.

## Goals / Non-Goals

**Goals:**
- Schema verification covers every HTTP request in a scenario (preconditions + action), not just the action
- Designer never uses live API responses as a source of truth for field names
- Designer checks actual role/permission definitions before generating 403-expectation scenarios
- Runner seeds the database before QA runs to prevent cross-run pollution

**Non-Goals:**
- Full test isolation per scenario (each scenario creating/destroying its own data — too complex for Phase 1)
- Automated role/permission extraction CLI tool (the Designer reads the seed file directly)
- Supporting non-Zod validation frameworks (addressed when needed)

## Decisions

### 1. Schema verification applies to ALL endpoints in a scenario

The Designer's rule "every request body field MUST be verified against the schema" currently applies only in practice to the action endpoint. It needs to explicitly cover precondition endpoints too.

The instruction change: when building precondition steps, the Designer MUST look up the schema for each precondition endpoint the same way it does for the action endpoint. If `POST /api/v1/properties` requires `city`, `state`, `zip` per `createPropertySchema`, those fields must be in the precondition body.

### 2. Schema files on disk are the sole source of truth

Add an explicit rule: **never determine field names by hitting the live API and reading error messages.** The running server may be on a different build than the source code on disk. Schema files (`schemas.ts`) are authoritative. Test files (`*.test.ts`) are secondary. Live API responses are never authoritative.

Priority order (unchanged, but now with an explicit exclusion):
1. Schema file on disk
2. Test file on disk
3. Spec text (flag uncertainty)
4. ~~Live API error response~~ — **NEVER**

### 3. Permission-denial scenarios require role/permission verification

Before generating a scenario that expects 403, the Designer MUST:
1. Identify the permission guard on the route (e.g., `requirePermission('purchase_requisitions:create')`)
2. Read the role/permission seed data (typically `src/db/seed/roles.ts` or equivalent)
3. Verify the test user's role actually LACKS the required permission
4. If the role HAS the permission, skip the 403 scenario and note it in the design summary

The config gains an optional `codebase.permissions_path` field to point at the role definitions file.

### 4. Runner executes seed_command before shared setup

The Runner SKILL.md already has Step 5 (seed command) but the instruction says "if configured" without emphasis. The change: make it clear that seed_command MUST run before shared setup when configured, and explain why (previous QA runs may have left data that affects current results).

## Risks / Trade-offs

**[Permission data location varies] → Config hint**
Role/permission definitions could be in seed files, migration files, or a separate RBAC config. The `codebase.permissions_path` config field lets each project specify where to look. Without it, the Designer searches common locations.

**[Seed command may be slow] → Acceptable**
Running `npm run db:seed` adds a few seconds to the start of each QA run. This is acceptable — data integrity is more important than speed.

**[Schema verification for every precondition adds token cost] → Bounded**
Most preconditions use endpoints already discovered during reconnaissance. The Designer already has the schema map — it just needs to consult it for preconditions too, not just the action.
