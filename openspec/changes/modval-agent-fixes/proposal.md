## Why

The first QA run on modval (a non-Example project) exposed three agent/tooling gaps that produced 8 failures out of 16 scenarios. None were real modval bugs — all were QA system limitations:

1. **HTTP client only sends JSON.** FastAPI `Form()` endpoints require `application/x-www-form-urlencoded`. The HTTP client hardcodes JSON encoding, so form endpoints return 422 (FastAPI request validation) before the handler logic ever runs. This caused 2 failures.

2. **Designer uses test fixture names instead of real resource names.** Tests use synthetic device/block names (`test_device`, `ui-block-a`) that only exist in test fixtures, not in the running demo. The Designer needs to read the project's config/data files to discover real resource names. This caused 2 failures.

3. **Executor error handling.** The HTML body assertion executor and web (Playwright) executor crash on certain inputs instead of returning structured `{ status: "error" }` JSON. The Runner can't collect results from crashed executors. This caused 4 errors.

## What Changes

- Add `content_type` field to scenario action and precondition format — supports `"json"` (default) and `"form"`
- Update HTTP client to encode form data as `application/x-www-form-urlencoded` when `content_type: form`
- Add `codebase.config_glob` to project config — points at project config/data files (e.g., `demo-config.yaml`) for resource name discovery
- Update Designer SKILL.md: read project config files for real resource names, not just test fixtures; identify form vs JSON endpoints from route decorators (`Form()` vs JSON body)
- Fix executor error handling: wrap CLI entry points (`run-scenario.ts`, `run-web-scenario.ts`) with top-level try/catch that always outputs valid JSON
- Fix modval scenarios with correct resource names and content types

## Capabilities

### New Capabilities
_(none)_

### Modified Capabilities
- `http-client`: Support form-encoded request bodies via `content_type: form`
- `scenario-format`: Add optional `content_type` field to action and precondition schemas
- `designer-agent`: Read project config files for resource discovery; identify form vs JSON endpoints
- `runner-agent`: CLI entry points always return valid JSON, even on crashes

## Impact

- **Modified**: `src/http/client.ts` — form encoding support
- **Modified**: `src/scenario/schema.ts` — `content_type` field
- **Modified**: `src/cli/run-scenario.ts`, `src/cli/run-web-scenario.ts` — error handling wrapper
- **Modified**: `src/config/schema.ts` — `codebase.config_glob` field
- **Modified**: `.claude/skills/qa-design/SKILL.md` — config file reading, form endpoint identification
- **Modified**: `projects/modval/config.yaml` — add `config_glob`
- **Modified**: modval scenario files — correct resource names + content types
