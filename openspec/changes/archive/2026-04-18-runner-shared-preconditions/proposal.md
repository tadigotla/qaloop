## Why

The Runner executes each scenario in complete isolation — every scenario logs in independently via `POST /api/v1/auth/login`. With 19 scenarios running in rapid succession, Example's rate limiter (10 requests/minute on the login endpoint) returns 429 after the 10th scenario, blocking all subsequent runs. This is not a bug — the rate limiter is working correctly. The Runner needs to be smarter about shared setup.

## What Changes

- Add a **shared setup file** (`projects/<project>/setup.yaml`) where common precondition steps (like login) are defined once per project
- The Runner executes shared setup steps **once per run** and seeds the resulting captured variables into every scenario's variable context
- The scenario executor (`run-scenario.ts`) accepts an optional `--context` flag to receive pre-seeded variables as JSON, so scenarios skip redundant preconditions
- Scenarios can reference shared variables (e.g., `{{admin_token}}`, `{{tenant_id}}`, `{{community_id}}`) without each defining their own login precondition
- The Designer skill is updated to generate scenarios that reference shared setup variables instead of repeating login preconditions

## Capabilities

### New Capabilities
- `shared-setup`: Per-project shared setup file (`setup.yaml`) that defines common precondition steps executed once per run, with captured variables available to all scenarios

### Modified Capabilities
- `runner-agent`: Runner executes shared setup before scenarios and passes captured variables to each scenario execution
- `scenario-format`: Scenarios can reference variables from shared setup without defining their own preconditions for those variables

## Impact

- **New file**: `projects/<project>/setup.yaml` (per project)
- **Modified**: `src/scenario/executor.ts` — accept pre-seeded variable context
- **Modified**: `src/cli/run-scenario.ts` — accept `--context` flag with JSON variables
- **Modified**: `.claude/skills/qa-run/SKILL.md` — execute shared setup before scenario loop
- **Modified**: `.claude/skills/qa-design/SKILL.md` — generate scenarios that use shared variables
- **Modified**: `AGENTS.md` — document shared setup format
- **Scenario files**: Existing scenarios simplified (login preconditions removed, replaced with `{{admin_token}}` references)
