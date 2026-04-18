## 1. Shared Setup File

- [x] 1.1 Create `projects/example/setup.yaml` with admin login (capture `admin_token`, `tenant_id`) and community resolution (capture `community_id`)
- [x] 1.2 Add setup.yaml schema validation in `src/scenario/setup.ts` — parse and validate the file using Zod, reusing the precondition step format with an added `name` field
- [x] 1.3 Implement `executeSharedSetup()` in `src/scenario/setup.ts` — execute steps sequentially using the HTTP client, accumulate captured variables, abort with clear error on failure
- [x] 1.4 Write tests for shared setup execution (success with captures, step failure aborts, capture failure aborts, missing file returns empty context)

## 2. Scenario Executor Context Support

- [x] 2.1 Update `executeScenario()` in `src/scenario/executor.ts` to accept an optional `initialContext: VariableContext` parameter that seeds the variable context before preconditions run
- [x] 2.2 Update `src/cli/run-scenario.ts` to accept a `--context` CLI flag with JSON string, parse it, and pass it to `executeScenario()`
- [x] 2.3 Write tests for context seeding (shared vars available in action, scenario precondition overrides shared var)

## 3. Runner Skill Update

- [x] 3.1 Update `.claude/skills/qa-run/SKILL.md` — add step between health check and scenario execution: read `setup.yaml`, execute shared setup, collect context, pass `--context` to each `run-scenario.ts` invocation
- [x] 3.2 Update `AGENTS.md` — document setup.yaml format and shared variables in the scenario format section

## 4. Designer Skill Update

- [x] 4.1 Update `.claude/skills/qa-design/SKILL.md` — add step to read `setup.yaml` if it exists, note available shared variables, generate scenarios that reference shared variables instead of repeating login preconditions

## 5. Simplify Existing Scenarios

- [x] 5.1 Remove redundant login and community-resolution preconditions from all approved scenarios in `projects/example/scenarios/approved/` that duplicate what `setup.yaml` provides
- [x] 5.2 Remove redundant preconditions from proposed scenarios in `projects/example/scenarios/proposed/`

## 6. Validation

- [x] 6.1 Run all 19+ approved scenarios via `/qa-run example` — verify all pass with no 429 errors, shared setup executes once, and the report is accurate
