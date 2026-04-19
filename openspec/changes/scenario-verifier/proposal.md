## Why

After 8 iterations of Designer SKILL.md improvements, the agent still produces false positives — wrong response field names (`id` instead of `document_id`), missing required fields in preconditions, incorrect permission assumptions. Each iteration adds another "remember to check X" rule to a 200-line instruction file. The LLM doesn't reliably follow all rules every time. We've hit the ceiling of the instruction-based approach.

The fix is to stop relying on the LLM to remember verification rules and instead build a deterministic verification tool — a linter for scenarios. The Designer generates scenarios using its best judgment (it's good at deciding *what* to test), then the verifier catches mechanical errors before scenarios are proposed.

## What Changes

- Build `src/cli/verify-scenario.ts` — a CLI tool that validates a scenario YAML file against the target project's codebase
- The verifier performs 5 deterministic checks:
  1. **Endpoint exists** — grep route files for the action and precondition paths
  2. **Request body fields match schema** — parse Zod schema, compare field names/casing/required for action AND precondition bodies
  3. **Response assertions match handler output** — parse the route handler's `reply.send()` to extract response field names, compare against assertion paths
  4. **Permission check for 403 scenarios** — verify the test role lacks the required permission
  5. **Idempotency check** — flag unique-constrained fields (emails, codes) that don't use `{{_timestamp}}`
- Update Designer SKILL.md to run `verify-scenario` after generating each scenario and fix issues before proposing
- Update Runner SKILL.md to optionally run verification as a pre-flight check
- Add `verify-scenario` to AGENTS.md CLI tools table

## Capabilities

### New Capabilities
- `scenario-verifier`: CLI tool that validates scenario YAML files against the target project's codebase — checks endpoint existence, request body schema match, response field name match, permission verification, and idempotency

### Modified Capabilities
- `designer-agent`: Designer runs verify-scenario after generating each scenario; fixes failures before proposing
- `runner-agent`: Runner can optionally verify scenarios before execution

## Impact

- **New file**: `src/cli/verify-scenario.ts` + supporting modules
- **New file**: `src/verification/` directory — endpoint checker, schema matcher, response matcher, permission checker
- **Modified**: `.claude/skills/qa-design/SKILL.md` — add verification step
- **Modified**: `.claude/skills/qa-run/SKILL.md` — add optional pre-flight verification
- **Modified**: `AGENTS.md` — document verify-scenario CLI
- **Dependencies**: None new — uses existing YAML parser, Zod, and file system access
- **Config**: Uses existing `codebase.routes_glob`, `codebase.tests_glob`, `codebase.permissions_path`
