## 1. Repository Scaffolding

- [x] 1.1 Initialize git repo, create `package.json` with TypeScript + tsx dependencies, `tsconfig.json` with ESM config
- [x] 1.2 Create directory structure: `agents/{designer,runner}/`, `src/{config,openspec,http,assertions,reporting,cli}/`, `projects/example/scenarios/{proposed,approved,rejected}/`, `projects/example/{state,reports}/`, `scripts/`
- [x] 1.3 Create `AGENTS.md` with shared context both agents read (project layout, scenario format reference, CLI tool inventory)

## 2. Project Config

- [x] 2.1 Implement config schema with Zod validation in `src/config/schema.ts` — all fields from the project-config spec
- [x] 2.2 Implement config loader in `src/config/loader.ts` — reads `projects/<name>/config.yaml`, validates, returns typed config
- [x] 2.3 Create `src/cli/validate-config.ts` — CLI entry point that loads config and prints JSON or error
- [x] 2.4 Write Example project config at `projects/example/config.yaml` pointing at `/path/to/target-repo`
- [x] 2.5 Write tests for config loader (valid config, missing fields, invalid kind)

## 3. OpenSpec Reader

- [x] 3.1 Implement spec parser in `src/openspec/parser.ts` — reads `specs/` directory, extracts capabilities, requirements, scenarios, and generates stable reference IDs
- [x] 3.2 Create `src/cli/parse-specs.ts` — CLI entry point that parses specs and prints JSON
- [x] 3.3 Write tests for spec parser (multi-capability project, empty specs dir, malformed spec file)

## 4. HTTP Client

- [x] 4.1 Implement HTTP client in `src/http/client.ts` — execute requests with method, path (relative to base_url), headers, body; return structured response (status, headers, parsed body)
- [x] 4.2 Implement variable interpolation in `src/http/interpolation.ts` — resolve `{{var}}` placeholders in strings and nested objects; error on unresolved variables
- [x] 4.3 Implement variable capture in `src/http/capture.ts` — extract values from response using dot-notation paths (`body.data.id`, `header.content-type`)
- [x] 4.4 Write tests for HTTP client, interpolation, and capture

## 5. Assertion Engine

- [x] 5.1 Implement assertion evaluator in `src/assertions/engine.ts` — evaluate `status`, `body`, and `header` check types; return `{passed, description, actual, expected}` per assertion
- [x] 5.2 Implement dot-notation path resolver for JSON body traversal (including array index access)
- [x] 5.3 Write tests for all assertion types: status match/mismatch, body equals/exists/contains/count/matches, header equals/contains, missing paths, missing headers

## 6. Scenario Executor

- [x] 6.1 Implement scenario loader in `src/cli/run-scenario.ts` — parse scenario YAML, validate structure, execute preconditions → action → assertions using HTTP client and assertion engine
- [x] 6.2 Implement precondition execution — run each precondition step in order, accumulate variable captures, short-circuit to `blocked` on failure
- [x] 6.3 Implement timeout enforcement — wrap scenario execution in a timeout, result is `error` on expiry
- [x] 6.4 Write tests for scenario executor (passing scenario, failed assertion, blocked precondition, timeout)

## 7. Reporting

- [x] 7.1 Implement report generator in `src/reporting/report.ts` — produce Markdown report from array of scenario results (summary, per-scenario details, per-spec coverage)
- [x] 7.2 Implement coverage state writer in `src/reporting/coverage.ts` — update `state/coverage.json` with per-spec coverage status
- [x] 7.3 Create `src/cli/generate-report.ts` — CLI entry point that reads results JSON, writes timestamped report + `latest.md` + `coverage.json`
- [x] 7.4 Write tests for report generation and coverage state

## 8. Designer Agent

- [x] 8.1 Write `agents/designer/AGENT.md` — instructions for the Designer: load config, parse specs, diff against existing scenarios, generate proposed scenario YAML files, write design summary
- [x] 8.2 Create `scripts/design.sh` — shell script that validates project config exists, sets up environment, invokes Claude Code with the Designer AGENT.md and project context
- [x] 8.3 Test Designer end-to-end: run against Example's auth specs, verify proposed scenarios are valid YAML with correct structure and spec references

## 9. Runner Agent

- [x] 9.1 Write `agents/runner/AGENT.md` — instructions for the Runner: load config, start app, wait for ready check, iterate approved scenarios calling `run-scenario.ts`, generate report, stop app, set exit code
- [x] 9.2 Create `scripts/run.sh` — shell script that validates project config exists, sets up environment, invokes Claude Code with the Runner AGENT.md and project context
- [x] 9.3 Test Runner end-to-end: manually approve a few Designer-generated scenarios for Example, run the Runner, verify report output and coverage state

## 10. Integration Validation

- [x] 10.1 Full loop on Example: run Designer → review proposed scenarios → approve a representative set → run Runner → verify report is accurate and no false positives
- [x] 10.2 Write a second minimal project config (can be a simple mock API) to verify the system works on a project other than Example without code changes
