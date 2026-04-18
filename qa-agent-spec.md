# QA Agent — Project Spec

## 1. Purpose

Build a local, spec-driven QA system composed of **two cooperating AI agents** that help validate development progress against OpenSpec-formatted specifications. The system is not a replacement for human QA judgment; it is a spec-aware test designer and executor that puts the human in the critical approval loop.

The system supports **multiple projects** (not simultaneously) and lives in its **own repository**, separate from the projects it tests.

---

## 2. Goals and Non-Goals

### Goals

- Read OpenSpec specs from a target project and derive concrete, executable test scenarios.
- Require human approval of scenarios before any execution.
- Execute approved scenarios against running applications (web UI or API) and report results.
- Track coverage and progress per project over time.
- Work across multiple projects via per-project configuration.
- Run locally, on demand. Not CI-integrated (yet).

### Non-Goals (v1)

- CI/CD integration.
- Running multiple projects simultaneously.
- Unit test generation or execution (scope is black-box behavioral testing).
- Exploratory testing beyond what specs imply.
- Replacing a human QA engineer's judgment on severity, UX, or priority.
- Performance, load, or security testing.

---

## 3. Architecture Overview

Two agents, shared capabilities, distinct responsibilities:

- **Designer Agent** — reads OpenSpec specs, produces proposed test scenarios with explicit pass/fail assertions, writes them to a review queue.
- **Runner Agent** — executes only human-approved scenarios, records results, updates coverage state, generates reports.

A human sits between them, reviewing and approving scenarios before execution.

```
┌──────────────┐   proposes   ┌───────────────┐   approves   ┌──────────────┐   executes   ┌─────────┐
│ OpenSpec     │ ───────────▶ │ Designer      │ ───────────▶ │ Human review │ ───────────▶ │ Runner  │
│ specs        │              │ Agent         │              │              │              │ Agent   │
└──────────────┘              └───────────────┘              └──────────────┘              └─────────┘
                                                                                                 │
                                                                                                 ▼
                                                                                          ┌─────────────┐
                                                                                          │ Reports +   │
                                                                                          │ coverage    │
                                                                                          └─────────────┘
```

---

## 4. Repository Layout

The agent system lives in its own repo, referred to here as `qa-agent/`.

```
qa-agent/
├── README.md
├── AGENTS.md                       # shared context both agents read
├── agents/
│   ├── designer/
│   │   └── AGENT.md                # Designer Agent instructions
│   └── runner/
│       └── AGENT.md                # Runner Agent instructions
├── skills/                         # shared capabilities
│   ├── read-openspec/              # parse OpenSpec structure
│   ├── invoke-api/                 # HTTP client for API testing
│   ├── invoke-web/                 # browser automation (Playwright)
│   ├── project-config/             # load and validate project configs
│   └── reporting/                  # markdown + JSON report generation
├── projects/
│   └── <project-name>/
│       ├── config.yaml             # project-specific settings
│       ├── scenarios/
│       │   ├── proposed/           # Designer writes here
│       │   ├── approved/           # human moves files here after review
│       │   ├── rejected/           # optional: keep rejected for learning
│       │   └── archived/           # scenarios superseded by spec changes
│       ├── state/
│       │   ├── coverage.json       # current coverage state (Runner writes)
│       │   └── history/            # dated snapshots for diff/trend
│       └── reports/
│           ├── latest.md           # most recent run report
│           └── <YYYY-MM-DD-HHmm>.md
├── scripts/                        # CLI entrypoints
│   ├── design.sh                   # invoke Designer for a project
│   └── run.sh                      # invoke Runner for a project
└── pyproject.toml                  # (or equivalent) — agent tooling deps
```

---

## 5. Project Configuration

Each project the agent knows about has a `config.yaml`:

```yaml
name: project-alpha
repo_path: /absolute/path/to/project-alpha
openspec_path: openspec/                  # relative to repo_path

kind: api                                  # 'api' | 'web'

# How to start the app under test
app:
  start_command: "npm run dev"
  working_dir: "."                         # relative to repo_path
  ready_check:
    type: http
    url: "http://localhost:3000/health"
    timeout_seconds: 30
  stop_command: null                       # null = SIGTERM the process

# Base URL for test invocations
base_url: "http://localhost:3000"

# Optional: test data / environment setup
setup:
  env_file: ".env.test"
  seed_command: "npm run seed:test"
  teardown_command: "npm run db:reset"

# Runner behavior
runner:
  on_failure: continue                     # 'continue' | 'stop'
  parallel: false                          # v1: always false
  timeout_per_scenario_seconds: 60
```

Missing or invalid configs cause both agents to fail fast with a clear error.

---

## 6. Scenario Format

Scenarios are YAML files, one scenario per file, stored under `projects/<name>/scenarios/<status>/`.

Filename convention: `<spec-slug>--<scenario-slug>.yaml`
Example: `auth-password-reset--expired-token.yaml`

```yaml
scenario_id: auth-password-reset--expired-token
spec_ref: openspec/specs/auth.md#password-reset
spec_requirement: "Password reset tokens expire after 24 hours"

status: proposed                           # proposed | approved | rejected
designer_notes: |
  Boundary case. Spec says 24h; testing 25h to confirm rejection.
  Consider adding a 23h55m "still valid" scenario as well.

preconditions:
  - "User exists: email=test@example.com"
  - "Password reset token issued 25 hours ago for this user"

action:
  type: api                                # api | web
  method: POST
  path: /api/auth/reset-password
  headers:
    Content-Type: application/json
  body:
    token: "<expired-token-fixture>"
    new_password: "NewPassword123!"

assertions:
  - description: "Request is rejected with 400"
    check: "response.status == 400"
  - description: "Error code indicates expired token"
    check: "response.body.error_code == 'TOKEN_EXPIRED'"
  - description: "User's password in DB is unchanged"
    check: "db.users.find(email='test@example.com').password_hash == <original-hash>"

human_review:
  approved_by: null
  approved_at: null
  edits: []
```

**Rules:**

- Only files in `scenarios/approved/` are executed.
- The human approves by moving the file from `proposed/` to `approved/` (or by flipping `status: approved` and relocating — convention to be picked during build).
- Assertions must be unambiguous. "Looks correct" is not a valid assertion.
- Each scenario cites exactly one primary spec requirement.

---

## 7. Designer Agent

### Responsibilities

1. Load project config; locate and parse OpenSpec specs (both `specs/` and `changes/`).
2. Diff against existing scenarios to identify what's new, changed, or stale.
3. For new/changed spec requirements, enumerate test scenarios covering:
   - Happy path
   - Documented edge cases
   - Boundary conditions implied by the spec (numeric thresholds, time limits, etc.)
   - Error paths explicitly described in the spec
4. Write each scenario as a YAML file to `scenarios/proposed/`.
5. Produce a summary for the human: what was proposed, what was skipped, why.
6. Flag scenarios where assertions could not be made precise, so the human can clarify.

### Constraints

- Must not write to `approved/`, `state/`, or `reports/`.
- Must not invoke the application under test.
- Must not speculate beyond the spec. If the spec is silent on a case, the scenario is either not created or clearly marked as "spec-silent — please confirm."
- Must cite the spec requirement for every scenario.

### Output

- Files in `scenarios/proposed/`.
- A `design-summary.md` in the project directory, overwritten each run.

---

## 8. Runner Agent

### Responsibilities

1. Load project config.
2. Start the app under test per config; wait for ready check.
3. Load all scenarios in `scenarios/approved/`.
4. For each scenario:
   - Establish preconditions (seed data, fixtures).
   - Perform the action.
   - Evaluate each assertion mechanically.
   - Record result: `pass`, `fail`, `blocked` (preconditions not met), `error` (runner-level failure).
5. Teardown after each scenario as configured.
6. Stop the app.
7. Update `state/coverage.json` with per-spec, per-requirement coverage.
8. Snapshot to `state/history/<timestamp>.json`.
9. Generate `reports/<timestamp>.md` and update `reports/latest.md`.

### Constraints

- Must not modify scenario files.
- Must not improvise when reality doesn't match the scenario. A setup failure is a `blocked` result, not a reason to adapt the action.
- Must evaluate assertions as literally as written. No "close enough" passes.
- On `on_failure: continue`, runs all scenarios regardless of individual failures.
- Honors `timeout_per_scenario_seconds`; timeouts are `error` results.

### Output

- Updated `state/coverage.json`.
- New history snapshot.
- New dated report; `latest.md` updated.
- Exit code reflects overall run: `0` = all pass, `1` = any fail/error, `2` = runner-level failure (couldn't start app, etc.).

---

## 9. Coverage State

`state/coverage.json` (machine source of truth):

```json
{
  "project": "project-alpha",
  "updated_at": "2026-04-17T14:22:00Z",
  "specs": {
    "openspec/specs/auth.md#password-reset": {
      "requirement": "Password reset tokens expire after 24 hours",
      "scenarios": [
        {
          "id": "auth-password-reset--expired-token",
          "status": "approved",
          "last_result": "pass",
          "last_run_at": "2026-04-17T14:22:00Z"
        }
      ],
      "coverage": "covered"
    },
    "openspec/specs/auth.md#password-reset-rate-limit": {
      "requirement": "Reset endpoint is rate-limited to 5 requests per hour per IP",
      "scenarios": [],
      "coverage": "gap"
    }
  }
}
```

Coverage values: `covered` (≥1 passing scenario), `partial` (scenarios exist but some fail), `gap` (no approved scenarios), `stale` (spec changed since last scenario review).

---

## 10. Reports

`reports/<timestamp>.md` — human-readable summary:

- Run metadata: project, timestamp, duration.
- Top-line: X passed, Y failed, Z blocked, N errored.
- Per-spec breakdown: which requirements are covered, which regressed, which are gaps.
- Full per-scenario results with failure details.
- Diff vs. previous run: newly passing, newly failing, newly added, newly removed.

`reports/latest.md` is always a copy of the most recent timestamped report.

---

## 11. Invocation

CLI-shaped entry points. For v1, simple shell scripts that invoke the appropriate agent with the right project context.

```bash
# Propose scenarios for a project
./scripts/design.sh project-alpha

# Execute approved scenarios
./scripts/run.sh project-alpha
```

These scripts set up the environment, load the config, and invoke the agent. Whether the agent is Claude Code, a standalone Python program wrapping the Anthropic API, or something else is an implementation detail — but v1 should pick one consistent approach.

---

## 12. Runtime Choice (v1)

**Recommendation:** Python-based tooling, with the agents themselves operated inside Claude Code running in the `qa-agent` repo. The agents reach into project repos via filesystem and shell; the project repos do not need Claude Code installed.

This keeps v1 simple while leaving a clear migration path to a fully standalone CLI (via the Anthropic API) if/when the agent needs to run in environments without Claude Code.

---

## 13. Capabilities Both Agents Share (Skills)

- **`read-openspec`**: Parse OpenSpec `specs/` and `changes/` directories into a structured in-memory representation of requirements.
- **`project-config`**: Load, validate, and expose `config.yaml` for a given project.
- **`invoke-api`**: HTTP client supporting method, headers, body, response capture, assertion evaluation. (Used by Runner; Designer may use for introspection — e.g., reading an OpenAPI schema if present — but not for testing.)
- **`invoke-web`**: Browser automation via Playwright. Used by Runner only in v1.
- **`reporting`**: Serialize coverage state and render markdown reports.

---

## 14. Build Phases

### Phase 1 — Minimum viable loop (API projects only)

- Repo scaffolding, one example project config.
- `read-openspec` + `project-config` skills.
- Designer Agent: reads specs, writes proposed scenarios for API kind.
- Manual approval (move files).
- Runner Agent: executes approved API scenarios, writes basic report.
- No coverage history, no diffs — just latest state.

**Exit criteria:** End-to-end run on one real project, API-only, produces a useful report.

### Phase 2 — Coverage + history

- `coverage.json` schema and maintenance.
- History snapshots and run-over-run diffs in reports.
- Spec-change detection ("requirement X changed since scenarios were approved → mark stale").

### Phase 3 — Web support

- `invoke-web` skill via Playwright.
- Scenario `action.type: web` with selector/interaction DSL.
- Runner handles both kinds.

### Phase 4 — Quality of life

- Better CLI ergonomics.
- Richer design summaries.
- Optional: re-design only affected scenarios on spec change.

---

## 15. Open Questions (to resolve during build)

- Exact approval convention: file-move vs. status-flip? (Suggest: file-move. Unambiguous and gitable.)
- Where do fixtures and seed data live? In the project repo, or mirrored in `qa-agent/projects/<name>/fixtures/`?
- How are secrets (API keys, test user passwords) handled? `.env.test` referenced in config is fine, but need a policy on not committing them.
- What's the assertion language? Start with a small expression DSL (as in the scenario example) or embed a real expression evaluator (jq, JMESPath, Python eval in sandbox)?
- How does the Designer Agent avoid duplicating existing scenarios on re-runs? (Hash spec requirement + key scenario parameters?)

---

## 16. Success Criteria for v1

- One agent repo works against at least two distinct API projects via configuration alone, no code changes.
- A full design → approve → run → report cycle takes under 15 minutes of human time for a small spec change.
- Reports make it obvious what regressed, what's new, and what has no coverage.
- Scenarios are readable enough that a non-author can review and approve them confidently.
- The Runner never produces a false "pass." Failures may happen; silent false positives must not.
