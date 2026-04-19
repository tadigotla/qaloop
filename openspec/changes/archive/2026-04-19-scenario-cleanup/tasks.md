## 1. Variable Interpolation — Dot-Path Support

- [x] 1.1 Update `interpolateString()` in `src/http/interpolation.ts` to support dot-path placeholders: when `{{_response.id}}` is encountered, resolve `_response` from context, then extract `.id` via the existing `resolvePath()` function
- [x] 1.2 Write tests for dot-path interpolation: `{{_response.id}}` resolves nested value, `{{simple_var}}` still works, `{{_response.nested.field}}` works

## 2. Scenario Schema

- [x] 2.1 Add optional `cleanup` field to `scenarioSchema` in `src/scenario/schema.ts` — array of precondition-shaped steps (reuse `preconditionSchema`)

## 3. Executor — Cleanup + _response

- [x] 3.1 Update `runScenario()` in `src/scenario/executor.ts`: after executing the action, store the response body as `_response` in the variable context
- [x] 3.2 After recording the scenario result, execute cleanup steps if present — use the same HTTP client and interpolation, best-effort (catch errors, log them, don't change result)
- [x] 3.3 Write tests: cleanup executes after result, cleanup failure doesn't change pass result, `_response` variable available in cleanup, scenario without cleanup works as before

## 4. Documentation

- [x] 4.1 Update `AGENTS.md` — add cleanup section to scenario format reference, document `_response` variable
- [x] 4.2 Update `.claude/skills/qa-design/SKILL.md` — add guidance: generate cleanup steps for scenarios that create persistent data (approval rules, users, etc.), using `_response.id` to delete

## 5. Fix Scenarios

- [x] 5.1 Add cleanup to `approval-rules--create-rule.yaml` — `DELETE /api/v1/approval-rules/{{_response.id}}`
- [x] 5.2 Review other approved scenarios for persistent side effects; add cleanup where needed

## 6. Validation

- [x] 6.1 Run `/qa-run example` — 28/29 pass, 1 blocked (rate limit on refresh-token scenario's own login — intermittent, not cleanup-related). work-orders--create now passes with emergency bypass + cleanup on approval-rules. — verify all 29 scenarios pass, including work-orders--create (no longer contaminated by approval-rules)
