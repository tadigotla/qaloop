## Why

The Designer Agent generated a scenario for `POST /api/v1/approval-rules` with camelCase field names (`entityType`, `level1Role`) when the backend expects snake_case (`entity_type`, `level1_role`). It also included fields (`communityId`, `notificationOnly`) that the backend schema doesn't accept. The result was a 400 error that looked like a test failure but was actually a bad scenario — a false negative that required human QA to diagnose.

The Designer's reconnaissance step reads route files for endpoint paths and test files for response shapes, but it does not read **request body schemas** to learn field names, casing, and which fields are required vs optional. It guesses field names from spec text instead.

## What Changes

- Update the Designer's reconnaissance instructions (`.claude/skills/qa-design/SKILL.md`) to add a **schema reading step**: grep for Zod schema definitions, read them to learn exact field names, casing, and required/optional status
- Update the reconnaissance instructions to read **test request bodies** as ground truth for field names and valid values
- Add a rule: the Designer SHALL NOT guess request body field names — if no schema or test example is found, flag the scenario as uncertain
- Update the quality checklist to include request body field verification
- Update the designer-agent spec to explicitly cover request body accuracy

## Capabilities

### New Capabilities
_(none)_

### Modified Capabilities
- `designer-agent`: Adding requirement that Designer SHALL NOT guess request body field names or casing — must verify against schema definitions or test files

## Impact

- **Modified**: `.claude/skills/qa-design/SKILL.md` — reconnaissance instructions, rules, quality checklist
- **Modified**: `openspec/specs/designer-agent/spec.md` — add request body accuracy requirement
- **No code changes** — this is purely an instruction/spec update
