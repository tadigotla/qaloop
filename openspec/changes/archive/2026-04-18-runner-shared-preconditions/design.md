## Context

The Runner executes scenarios sequentially, each in total isolation. Every scenario that needs authentication includes its own `POST /api/v1/auth/login` precondition. With Example's 10 req/min rate limit on login, runs with more than ~10 scenarios hit 429 errors and cascade-block everything after.

The current architecture:
```
Runner
  ├── scenario 1: login → setup → action → assert
  ├── scenario 2: login → setup → action → assert   ← 2nd login
  ├── scenario 3: login → setup → action → assert   ← 3rd login
  ├── ...
  └── scenario 19: login → setup → action → assert  ← 429!
```

What we need:
```
Runner
  ├── shared setup: login once → capture token, tenant_id, community_id
  ├── scenario 1: (uses shared vars) → action → assert
  ├── scenario 2: (uses shared vars) → action → assert
  ├── ...
  └── scenario 19: (uses shared vars) → action → assert
```

## Goals / Non-Goals

**Goals:**
- Login (and other common setup) executes once per run, not once per scenario
- Captured variables from shared setup are available to all scenarios
- Scenarios become simpler — no redundant login preconditions
- Backwards compatible — scenarios with their own preconditions still work

**Non-Goals:**
- Token refresh mid-run (tokens are short-lived but a single run completes well within the 15-minute access token TTL)
- Per-scenario isolation guarantees (shared setup means scenarios share state; this is a feature, not a bug)
- Automatic rate-limit detection and retry

## Decisions

### 1. Shared setup lives in `projects/<project>/setup.yaml`

A per-project YAML file defines common precondition steps using the same format as scenario preconditions:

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

**Why a separate file, not config.yaml:** Setup steps are operational (credentials, API calls), not configuration. They change when test data changes, not when the project structure changes. Keeping them separate also means they can be gitignored if they contain secrets.

**Why reuse precondition format:** The steps are identical in structure to scenario preconditions — method, path, headers, body, capture. No new format to learn or implement.

**Alternative considered:** Embedding setup in config.yaml under a `shared_preconditions` key. Rejected because config.yaml is for project metadata, and mixing operational test steps with config creates a cluttered file.

### 2. Runner executes setup.yaml once before the scenario loop

The Runner skill reads `setup.yaml`, executes each step sequentially using the existing HTTP client and capture logic, and collects all captured variables into a context object. If any setup step fails, the entire run is aborted (exit code 2) since all scenarios depend on it.

**Why abort on setup failure:** If login fails, every scenario will fail. There's no point running them.

### 3. `run-scenario.ts` accepts pre-seeded context via `--context`

```bash
npx tsx src/cli/run-scenario.ts example scenario.yaml --context '{"admin_token":"jwt...","tenant_id":"abc"}'
```

The executor merges the pre-seeded context with any scenario-specific precondition captures. Scenario preconditions can still override shared variables if needed.

**Why CLI flag, not environment variable:** JSON on the command line is explicit and visible. Environment variables would work but are harder to debug and could leak across processes.

**Alternative considered:** Having the Runner write context to a temp file and pass the path. Adds filesystem I/O for no real benefit since the JSON is small.

### 4. Scenarios drop redundant login preconditions

Scenarios that previously had:
```yaml
preconditions:
  - method: POST
    path: /api/v1/auth/login
    body: { email: "admin@sunset.com", password: "Password123" }
    capture: { admin_token: "body.accessToken", tenant_id: "jwt.accessToken.tenantId" }
  - method: GET
    path: /api/v1/tenants/{{tenant_id}}/communities
    headers: { Authorization: "Bearer {{admin_token}}" }
    capture: { community_id: "body.0.id" }
```

Now just use the shared variables directly:
```yaml
preconditions: []
# or omit preconditions entirely — {{admin_token}}, {{tenant_id}}, {{community_id}} come from setup.yaml
```

Scenarios that need *different* auth (e.g., login as resident) keep their own preconditions. The shared context provides a default; scenarios override as needed.

### 5. Designer generates scenarios that reference shared variables

The Designer skill is updated to:
1. Read `setup.yaml` if it exists
2. Note which variables are available from shared setup
3. Generate scenarios that reference shared variables instead of repeating login steps
4. Only add scenario-specific preconditions for non-default auth or unique setup

## Risks / Trade-offs

**[Shared state between scenarios] → Acceptable for v1**
Scenarios share the login token and tenant/community context. If one scenario mutates shared state (e.g., deletes a community), subsequent scenarios could break. Mitigation: scenarios should create their own test-specific resources (tickets, work orders) rather than depending on shared resources. The shared setup only provides auth context and discovery (tenant ID, community ID).

**[Setup.yaml contains credentials] → Same risk as scenario files**
The setup file has passwords in plaintext. This is the same as the current scenario files. Mitigation: `.gitignore` the file if needed, or use environment variable interpolation (future enhancement).

**[Token expiry mid-run] → Not a concern for v1**
Example access tokens last 15 minutes. A run of 20 scenarios takes ~5 seconds. Well within the window.

## Migration Plan

1. Create `setup.yaml` for Example with admin login + community resolution
2. Update `run-scenario.ts` to accept `--context` flag
3. Update Runner skill to execute setup.yaml and pass context
4. Simplify existing approved scenarios (remove redundant login preconditions)
5. Update Designer skill to reference shared variables
6. Re-run all scenarios to verify
