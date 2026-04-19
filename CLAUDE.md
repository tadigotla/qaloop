# QA Agent System

Spec-driven QA system with two AI agents that validate API projects against OpenSpec specifications.

## Quick Reference

```bash
/qa-design example    # Designer: reads specs + code, proposes test scenarios
/qa-run example       # Runner: seeds DB, executes approved scenarios, generates report
```

Workflow: design → review proposed YAML → `mv proposed/* approved/` → run → read report.

## Project Structure

```
src/                        # TypeScript tooling (68 tests + 33 verification tests)
├── cli/                    # CLI entry points: validate-config, parse-specs, run-scenario, run-setup, generate-report, verify-scenario
├── config/                 # Project config loader + Zod schema
├── scenario/               # Scenario executor, schema, shared setup
├── assertions/             # Assertion engine + dot-notation path resolver
├── http/                   # HTTP client, variable interpolation (supports {{_response.id}} dot-paths), capture (body/jwt/header)
├── reporting/              # Markdown report + coverage state generator
├── verification/           # Scenario verifier: endpoint checker, schema matcher, response matcher, permission checker, idempotency checker
└── utils/                  # Glob utility

projects/<name>/            # Per-project workspace
├── config.yaml             # Project config (repo path, base URL, codebase globs, permissions path)
├── setup.yaml              # Shared preconditions (login once per run, all role tokens)
├── scenarios/              # proposed/ → approved/ → rejected/
├── state/coverage.json     # Generated coverage state
└── reports/                # Generated run reports

.claude/skills/
├── qa-design/SKILL.md      # Designer Agent instructions
└── qa-run/SKILL.md         # Runner Agent instructions
```

## Development

```bash
npm test              # Run all tests (vitest)
npm run build         # TypeScript build
```

### Key conventions

- **ESM** — `"type": "module"` in package.json, `.js` extensions in imports
- **Zod** for all schema validation
- **Vitest** for testing — run with `npx vitest run`
- Scenario YAML files use **structured assertions** (not expression DSLs): `check: status/body/header`
- Variable interpolation supports dot-paths: `{{_response.id}}`, `{{_response.data.name}}`
- Built-in variables: `_timestamp` (unique per scenario), `_response` (action response body, available in cleanup)

### Adding a new project

1. Create `projects/<name>/config.yaml` (see `projects/example/config.yaml` as reference)
2. Create `projects/<name>/setup.yaml` with login steps for each role
3. Create scenario directories: `scenarios/{proposed,approved,rejected}/`
4. Run `/qa-design <name>` to generate scenarios

### config.yaml fields

Required: `name`, `repo_path`, `openspec_path`, `kind: api`, `app` (start/stop/health), `base_url`
Optional: `setup` (seed/teardown), `runner` (on_failure, timeout), `codebase` (routes_glob, tests_glob, permissions_path)

## Agent Design Principles (learned through iteration)

1. **Schema files on disk are the sole source of truth** for field names and casing. Never trust live API error responses — the running server may be on a different build.

2. **Schema verification applies to ALL endpoints** in a scenario — preconditions AND action. Missing a required field in a precondition causes `blocked`, not `fail`.

3. **Check role/permission definitions** before generating 403 scenarios. The role may actually have the permission.

4. **Use `{{_timestamp}}`** for fields with unique constraints (emails, codes) to ensure idempotency across runs.

5. **Add `cleanup` sections** to scenarios that create persistent data (approval rules, etc.) to prevent intra-run contamination. Cleanup runs after the result is recorded and uses `{{_response.id}}`.

6. **Shared setup** (`setup.yaml`) logs in all roles once. Scenarios reference shared tokens (`{{admin_token}}`, `{{staff_token}}`, etc.) instead of doing their own logins — respects rate limits.

7. **Run `verify-scenario`** after generating scenarios. It catches wrong field names, missing required fields, casing mismatches, and permission errors deterministically.

8. **Runner must seed** (`seed_command`) before each run to prevent cross-run DB pollution.

## OpenSpec Workflow

This project uses OpenSpec for change management: `/opsx:propose`, `/opsx:apply`, `/opsx:archive`.

Specs live in `openspec/specs/`. Archived changes in `openspec/changes/archive/`.
