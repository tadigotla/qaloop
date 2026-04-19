## Why

The Designer currently generates ~1 test scenario per requirement, picking one representative case. But the OpenSpec specs already define 364 specific scenarios across 122 API-testable requirements (3 per requirement on average). These spec scenarios describe exact WHEN/THEN conditions — valid transitions, error codes, boundary values, permission checks — that the Designer ignores.

We have 55 test scenarios covering 30 requirements. The specs tell us exactly what 364 tests should look like. The Designer should generate a test for every spec scenario, not just one per requirement.

## What Changes

- Update Designer SKILL.md: for each requirement, enumerate ALL `#### Scenario:` blocks from the spec and generate a corresponding test scenario for each one
- Add coverage rules for specific patterns:
  - **State machines**: generate a scenario for every valid transition AND every documented invalid transition
  - **CRUD endpoints**: generate happy path + each documented error code (400, 404, 422, 403)
  - **Permission-gated endpoints**: test both authorized role (200/201) AND unauthorized role (403)
  - **Boundary conditions**: generate scenarios for each documented threshold or limit
- Update the design summary to report scenario-level coverage: "X of Y spec scenarios covered"
- No new tooling — purely Designer instruction improvements

## Capabilities

### New Capabilities
_(none)_

### Modified Capabilities
- `designer-agent`: Designer generates one test scenario per spec scenario (not per requirement), covering all documented paths exhaustively

## Impact

- **Modified**: `.claude/skills/qa-design/SKILL.md` — exhaustive coverage rules
- **Modified**: `AGENTS.md` — document the coverage model
- **Expected outcome**: Example coverage jumps from ~55 to ~150-200 scenarios (not all 364 spec scenarios will have matching routes, but most will)
- **No code changes** — purely instruction update
