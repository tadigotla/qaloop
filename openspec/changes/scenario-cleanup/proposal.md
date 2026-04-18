## Why

Scenarios that create persistent data contaminate later scenarios in the same run. Specifically, `approval-rules--create-rule` creates a tenant-wide approval rule that causes `work-orders--create` to fail — the ticket transition hits the new rule and routes through board approval instead of auto-approving. The scenario is correct; the data it leaves behind is the problem.

Database re-seeding between every scenario is too slow. What's needed is per-scenario cleanup: each scenario cleans up the data it created, after its result is recorded.

## What Changes

- Add optional `cleanup` section to the scenario YAML format — same structure as preconditions, executes after assertions are evaluated and the result is recorded
- Make the action response body available as `_response` in the variable context, so cleanup steps can reference created resource IDs (e.g., `{{_response.id}}`)
- Cleanup failures are logged but do NOT affect the scenario result
- Update the scenario schema (`src/scenario/schema.ts`) and executor (`src/scenario/executor.ts`) to support cleanup
- Update the Designer SKILL.md to generate cleanup steps for scenarios that create persistent data
- Fix `approval-rules--create-rule` to delete the rule it creates

## Capabilities

### New Capabilities
_(none)_

### Modified Capabilities
- `scenario-format`: Adding optional `cleanup` section and `_response` built-in variable for action response body access
- `runner-agent`: Runner executes cleanup steps after recording the scenario result

## Impact

- **Modified**: `src/scenario/schema.ts` — add `cleanup` field to scenario schema
- **Modified**: `src/scenario/executor.ts` — store action response as `_response`, execute cleanup after assertions
- **Modified**: `.claude/skills/qa-design/SKILL.md` — Designer generates cleanup steps
- **Modified**: `AGENTS.md` — document cleanup format
- **Modified**: `projects/example/scenarios/approved/approval-rules--create-rule.yaml` — add cleanup to delete created rule
- **Tests**: New tests for cleanup execution (success, failure doesn't affect result)
