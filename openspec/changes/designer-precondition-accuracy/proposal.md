## Why

A QA engineer validated the latest 29-scenario run and found all 5 failures are false positives — bad scenarios, not real bugs. The root causes are four systemic gaps in how the agents work:

1. **Designer reads schemas for the action endpoint but not for precondition endpoints.** Property creation missing `city`/`state`/`zip`, unit creation missing `unitType`, user creation has extra `role` field — all because the Designer only verified the schema for the endpoint under test, not the setup steps.

2. **Designer trusted live API error responses over schema files on disk.** For approval-rules, the Designer debugged by hitting the running API (which was on an old build with `.strip()`) and used the error message's field names. The schema file says `entityType` (camelCase) but the stale server returned errors mentioning `entity_type` (snake_case). Schema files on disk are the only source of truth.

3. **Designer generates 403-expectation scenarios without checking role/permission data.** The procurement scenario assumed staff can't create PRs, but `maintenance_staff` has `purchase_requisitions:create` per the seed data. The Designer needs to read role definitions before writing permission-denial scenarios.

4. **Runner doesn't execute `seed_command` before scenarios.** Previous QA runs created orphan approval rules that polluted the DB, causing work-order creation to fail. The Runner already has `setup.seed_command` in config but doesn't use it.

## What Changes

- Update Designer SKILL.md: schema verification applies to ALL endpoints in a scenario (preconditions + action), not just the action
- Update Designer SKILL.md: add explicit rule that schema files on disk are the only source of truth — never debug against live API responses
- Update Designer SKILL.md: add reconnaissance step for role/permission definitions before generating permission-denial (403) scenarios
- Update Runner SKILL.md: execute `seed_command` if configured, before shared setup
- Update designer-agent spec to cover precondition accuracy and permission verification
- Update runner-agent spec to require seed execution
- Fix all 5 broken scenarios

## Capabilities

### New Capabilities
_(none)_

### Modified Capabilities
- `designer-agent`: Schema verification extends to precondition endpoints; permission-denial scenarios require role/permission verification; schema files on disk are sole source of truth
- `runner-agent`: Runner SHALL execute `seed_command` before shared setup when configured

## Impact

- **Modified**: `.claude/skills/qa-design/SKILL.md` — reconnaissance and rules sections
- **Modified**: `.claude/skills/qa-run/SKILL.md` — seed execution step
- **Modified**: `openspec/specs/designer-agent/spec.md`, `openspec/specs/runner-agent/spec.md`
- **Modified**: 5 scenario files in `projects/example/scenarios/approved/`
- **No code changes** — purely instruction and scenario fixes
