# QA Agent System — Shared Context

This file is read by both the Designer and Runner agents. It describes the project layout, scenario format, and available CLI tools.

## Invocation

The agents are Claude Code skills:

| Skill | Command | What it does |
|-------|---------|--------------|
| Designer | `/qa:design <project>` | Reads specs + codebase, proposes test scenarios |
| Runner | `/qa:run <project>` | Executes approved scenarios, generates reports |

## Project Layout

```
qa-agent/
├── .claude/skills/
│   ├── qa-design/SKILL.md   # Designer Agent skill
│   └── qa-run/SKILL.md      # Runner Agent skill
├── src/                     # TypeScript tooling (do not modify)
├── projects/<name>/
│   ├── config.yaml          # Project-specific settings
│   ├── scenarios/
│   │   ├── proposed/        # Designer writes here
│   │   ├── approved/        # Human moves files here
│   │   └── rejected/        # Human moves files here
│   ├── state/
│   │   └── coverage.json    # Runner writes here
│   └── reports/
│       ├── latest.md        # Most recent run report
│       └── <timestamp>.md   # Historical reports
└── AGENTS.md                # This file (shared context)
```

## Workflow

```
/qa:design example
    │
    ├── parses OpenSpec specs
    ├── reads target project's route files + test files
    ├── generates scenario YAML files in scenarios/proposed/
    │
    ▼
Human reviews proposed scenarios
    │
    ├── mv scenarios/proposed/foo.yaml scenarios/approved/
    │
    ▼
/qa:run example
    │
    ├── starts target app
    ├── executes each approved scenario via HTTP
    ├── generates report + coverage state
    └── stops target app
```

## Scenario Format

Each scenario is a YAML file in `projects/<project>/scenarios/<status>/`.

Filename: `<capability-slug>--<requirement-slug>--<scenario-slug>.yaml`

The three-level naming supports multiple scenarios per requirement (deep coverage).

```yaml
scenario_id: user-security--login-success
spec_ref: openspec/specs/user-security/spec.md#email-and-password-authentication
spec_requirement: "Successful login issues access and refresh tokens"
status: proposed

designer_notes: |
  Happy path for login. Verified endpoint exists at POST /api/v1/auth/login.

action:
  method: POST
  path: /api/v1/auth/login
  body:
    email: "admin@sunset.com"
    password: "Password123"

assertions:
  - check: status
    expected: 200
  - check: body
    path: "accessToken"
    exists: true
  - check: body
    path: "refreshToken"
    exists: true
```

### Web Scenarios (kind: web)

For browser-based testing, use `kind: web` with step-based actions:

```yaml
scenario_id: webui-launcher--wizard-shown
spec_ref: openspec/specs/webui-launcher/spec.md#startup-wizard
spec_requirement: "Wizard handles the no-active-visit case"
kind: web

action:
  steps:
    - goto: /
    - waitFor: "#wizard"
    - assert:
        selector: "#wizard"
        text_contains: "new visit"
    - assert:
        selector: "#wizard form"
        exists: true
```

**Step types:** `goto`, `click`, `type`, `fill`, `submit`, `waitFor`, `wait`, `assert`

**Web assertions:**

| Field | Description |
|-------|-------------|
| `selector` + `exists` | Element exists (true/false) |
| `selector` + `text_contains` | Element text includes substring |
| `selector` + `count` | Number of matching elements |
| `selector` + `attribute` + `equals` | Element attribute value |
| `url` | Current URL pathname equals |
| `url_contains` | Current URL includes substring |

Web scenarios use Playwright (Chromium headless). Preconditions and cleanup still use HTTP.

### Shared Setup (setup.yaml)

Each project can have a `projects/<project>/setup.yaml` that defines common precondition steps executed **once per run**. Variables captured in setup are available to all scenarios via `{{variable}}` interpolation.

```yaml
# projects/example/setup.yaml
steps:
  - name: "Login as admin"
    method: POST
    path: /api/v1/auth/login
    body:
      email: "admin@sunset.com"
      password: "Password123"
    capture:
      admin_token: "body.accessToken"
      tenant_id: "jwt.accessToken.tenantId"

  - name: "Resolve community"
    method: GET
    path: /api/v1/tenants/{{tenant_id}}/communities
    headers:
      Authorization: "Bearer {{admin_token}}"
    capture:
      community_id: "body.0.id"
```

Scenarios can then reference `{{admin_token}}`, `{{tenant_id}}`, `{{community_id}}` without their own login preconditions.

### Preconditions

Preconditions are API calls executed before the main action. They support:
- `method`, `path`, `headers`, `body` — the HTTP request
- `capture` — extract values from response:
  - `body.<path>` — from JSON response body: `{ var_name: "body.id" }`
  - `header.<name>` — from response header: `{ ct: "header.content-type" }`
  - `jwt.<token-field>.<claim>` — decode JWT from body and extract claim: `{ tenant_id: "jwt.accessToken.tenantId" }`
- `{{variable}}` interpolation in any string value in subsequent steps

### Cleanup

Scenarios can include an optional `cleanup` section that runs after assertions are evaluated. Cleanup steps use the same format as preconditions and have access to `{{_response.id}}` (the action's response body).

```yaml
cleanup:
  - method: DELETE
    path: /api/v1/approval-rules/{{_response.id}}
    headers:
      Authorization: "Bearer {{admin_token}}"
```

- Cleanup runs **after** the result is recorded — failures don't change the result
- Use cleanup for scenarios that create persistent data (approval rules, users) that could affect other scenarios
- `_response` is the parsed JSON body from the action's HTTP response

### Built-in Variables

| Variable | Description |
|----------|-------------|
| `_timestamp` | Current timestamp (ms since epoch), unique per scenario |
| `_response` | Action response body (object), available in cleanup via dot-path: `{{_response.id}}` |

### Assertions

Structured checks evaluated mechanically:

| check    | fields                        | description                          |
|----------|-------------------------------|--------------------------------------|
| `status` | `expected`                    | HTTP status code equals expected     |
| `body`   | `path` + one of below        | JSON body at dot-notation path (use `path: ""` for full-body HTML matching) |
|          | `equals`                      | Strict equality                      |
|          | `exists`                      | Path resolves (true) or not (false)  |
|          | `contains`                    | String contains substring            |
|          | `count`                       | Array length equals value            |
|          | `matches`                     | String matches regex                 |
| `header` | `name` + `equals`/`contains` | Response header check                |

## CLI Tools

Agents invoke these via `npx tsx src/cli/<tool>.ts`:

| Command                                        | Description                                    |
|------------------------------------------------|------------------------------------------------|
| `validate-config <project>`                    | Load and validate project config, print JSON   |
| `parse-specs <project>`                        | Parse OpenSpec specs, print structured JSON     |
| `run-scenario <project> <file> [--context json]`| Execute one scenario, print result JSON        |
| `generate-report <project> <results-json-file>`| Generate markdown report + coverage state      |
| `verify-scenario <project> <scenario-file>`   | Lint a scenario against the codebase (endpoints, schemas, response fields, permissions, idempotency) |
| `run-web-scenario <project> <file> [--context json] [--headed]` | Execute a web (Playwright) scenario, print result JSON |

## Constraints

- **Designer**: Only writes to `scenarios/proposed/`. Never invokes the target app. Never guesses endpoints — must verify against codebase.
- **Runner**: Never modifies scenario files. Never improvises. Reports `blocked` on setup failures, not `fail`.
- **Both**: Read project config via `validate-config` before doing anything else.
