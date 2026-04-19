## 1. Form Encoding Support

- [x] 1.1 Add `content_type` field to `actionSchema` and `preconditionSchema` in `src/scenario/schema.ts` — `z.enum(["json", "form"]).default("json").optional()`
- [x] 1.2 Update `executeRequest()` in `src/http/client.ts` — when `content_type` is `"form"`, encode body as URL-encoded string and set `Content-Type: application/x-www-form-urlencoded`
- [x] 1.3 Update `executePreconditions()` and `runScenario()` in `src/scenario/executor.ts` to pass `content_type` to the HTTP client
- [x] 1.4 Write tests for form encoding: form body encoded correctly, JSON body unchanged when no content_type, form body with special characters

## 2. Project Config Files for Resource Discovery

- [x] 2.1 Add `config_glob` to `codebaseSchema` in `src/config/schema.ts`
- [x] 2.2 Update `projects/modval/config.yaml` with `codebase.config_glob: "*.yaml"`
- [x] 2.3 Update Designer SKILL.md: add reconnaissance step to read project config/data files matched by `codebase.config_glob` for real resource names (device names, block IDs, entity names); warn that test fixtures use synthetic names

## 3. Designer — Form Endpoint Detection

- [x] 3.1 Update Designer SKILL.md: when reading route handlers, look for `Form(...)` parameters in Python (FastAPI) or form-parsing middleware; generate scenarios with `content_type: form` for those endpoints

## 4. Executor Error Handling

- [x] 4.1 Wrap `src/cli/run-scenario.ts` main body in top-level try/catch that outputs valid JSON error result on any unhandled exception
- [x] 4.2 Wrap `src/cli/run-web-scenario.ts` main body in same error-safe pattern
- [x] 4.3 Write test: verify that a malformed scenario file produces valid JSON error output (not a crash)

## 5. Fix Modval Scenarios

- [x] 5.1 Fix `webui-actions--block-detail-page.yaml` — use real block ID from modval demo-config (e.g., `demo-sel-current`)
- [x] 5.2 Fix `webui-actions--sunspec-no-config.yaml` — use real device name without sunspec config (e.g., `demo_sel`)
- [x] 5.3 Fix `webui-actions--mark-bad-value.yaml` — add `content_type: form` and use real block ID
- [x] 5.4 Fix `webui-launcher--switch-nonexistent-visit.yaml` — add `content_type: form`
- [x] 5.5 Fix remaining HTML/web scenarios that errored — ensure they produce valid results

## 6. Validation

- [x] 6.1 Run all existing Example tests to confirm no regressions
- [x] 6.2 Run modval scenarios — verify improvements (fewer failures from form encoding and resource names)
