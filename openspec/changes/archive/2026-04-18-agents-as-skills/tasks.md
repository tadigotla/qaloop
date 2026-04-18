## 1. Config Schema Update

- [x] 1.1 Add optional `codebase` section to `src/config/schema.ts` with `routes_glob` (string, optional) and `tests_glob` (string, optional)
- [x] 1.2 Update `projects/example/config.yaml` to include `codebase.routes_glob: "src/routes/**/*.ts"` and `codebase.tests_glob: "src/test/**/*.ts"`
- [x] 1.3 Update config loader tests to cover: config with codebase section, config without codebase section

## 2. Designer Skill

- [x] 2.1 Create `.claude/skills/qa-design/SKILL.md` with the full Designer Agent workflow: load config, parse specs, codebase reconnaissance, check existing scenarios, generate scenarios, write design summary
- [x] 2.2 Include the reconnaissance instructions: read route files via `codebase.routes_glob`, grep for endpoint declarations, read test files via `codebase.tests_glob`, learn response shapes and auth patterns
- [x] 2.3 Include the cross-reference rule: verify every endpoint path against route files before using it in a scenario; flag unmatched requirements in the design summary
- [x] 2.4 Include fallback discovery instructions for when globs are not configured

## 3. Runner Skill

- [x] 3.1 Create `.claude/skills/qa-run/SKILL.md` with the full Runner Agent workflow: load config, start app, health check, execute scenarios, generate report, stop app, print summary
- [x] 3.2 Include all Runner constraints: no file modification, no improvisation, blocked vs fail vs error distinction, always stop the app

## 4. Shared Context Update

- [x] 4.1 Update `AGENTS.md` to reference `/qa:design` and `/qa:run` skill invocation instead of shell scripts; update the scenario example to use correct endpoint paths (remove the `/api/v1/auth/register` example)

## 5. Cleanup

- [x] 5.1 Remove `agents/designer/AGENT.md` and `agents/runner/AGENT.md`
- [x] 5.2 Remove `scripts/design.sh` and `scripts/run.sh`
- [x] 5.3 Remove empty `agents/` and `scripts/` directories

## 6. Validation

- [ ] 6.1 Invoke `/qa:design example` — verify it reads Example's route files and test files, produces scenarios with correct endpoint paths and response shapes, writes a design summary
- [ ] 6.2 Approve a few generated scenarios and invoke `/qa:run example` — verify it executes scenarios against the running app and produces an accurate report
