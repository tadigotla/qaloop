## Context

This is a greenfield project. The repository currently contains only `qa-agent-spec.md` (the project vision) and OpenSpec workflow tooling. No code exists yet.

The system has two users: the **Developer** (human who reviews scenarios and runs agents) and the **Target App** (any project with OpenSpec specs and an HTTP API — Example is the first).

The agents are Claude Code sessions guided by AGENT.md files. They use Claude's tool-use capabilities to read files, write YAML, and invoke shell commands. The mechanical work — HTTP requests, assertion evaluation, report generation — is handled by TypeScript tooling that the agents call as CLI commands.

## Goals / Non-Goals

**Goals:**
- End-to-end loop: specs → proposed scenarios → human approval → execution → report
- API-only testing (black-box, over HTTP)
- Portable across projects via `config.yaml`
- Deterministic assertion evaluation (no LLM in the assertion path)
- Human always in the approval loop

**Non-Goals:**
- Web/browser testing (Phase 3)
- Coverage history and run-over-run diffs (Phase 2)
- Spec-change staleness detection (Phase 2)
- CI/CD integration
- Parallel scenario execution

## Decisions

### 1. Agents are Claude Code sessions with AGENT.md files

The Designer and Runner are invoked as Claude Code sessions, each reading an AGENT.md file that defines their role, constraints, and available tools.

**Why:** The Developer already uses Claude Code. No additional runtime to install. The agents need LLM reasoning — the Designer to interpret specs and decide what to test, the Runner to orchestrate execution and interpret unexpected situations. Claude Code provides this natively.

**Alternative considered:** Standalone Python CLI calling the Anthropic API directly. More portable but significantly more infrastructure to build (API key management, token budgets, tool implementations). Deferred to a future phase if/when agents need to run without Claude Code.

### 2. TypeScript for the mechanical layer

All deterministic operations — HTTP requests, assertion evaluation, config loading, YAML parsing, report generation — are TypeScript CLI tools that agents invoke via shell.

**Why:** The Developer's primary stack is TypeScript (Example is Fastify + React). One runtime, familiar tooling, npm ecosystem. The agents call these tools via `npx tsx scripts/...` or compiled commands.

**Alternative considered:** Python (better HTTP testing ecosystem with `httpx`/`requests`). Rejected because adding a second runtime for the qa-agent repo adds friction, and Node's `fetch` + `zod` covers all needs.

### 3. Structured YAML assertions (no expression DSL)

Assertions are structured YAML objects, not string expressions. The assertion engine evaluates them mechanically.

```yaml
assertions:
  - check: status
    expected: 200
  - check: body
    path: "data.id"
    exists: true
  - check: body
    path: "data.status"
    equals: "NEW"
  - check: body
    path: "data.items"
    count: 3
  - check: header
    name: "content-type"
    contains: "application/json"
```

Supported check types for Phase 1:
- `status` — HTTP status code equals `expected`
- `body` — JSON body at `path` (dot-notation): `equals`, `exists`, `contains`, `count`, `matches` (regex)
- `header` — Response header `name`: `equals`, `contains`

**Why:** Machine-evaluable without parsing an expression language. No sandbox needed. LLM can generate these reliably. Human can read them at a glance. Extensible — new check types are just new cases in a switch statement.

**Alternative considered:** JMESPath expressions (`response.body | length(@) > 0`). More powerful but harder for the LLM to generate correctly and for humans to review quickly. The structured format covers 95%+ of API testing needs.

### 4. Preconditions via the target app's own API

Scenario preconditions are expressed as a sequence of API calls to the target app itself, with variable capture for chaining.

```yaml
preconditions:
  - method: POST
    path: /api/v1/auth/login
    body:
      email: "admin@test.com"
      password: "admin123"
    capture:
      admin_token: "body.accessToken"

  - method: POST
    path: /api/v1/tickets
    headers:
      Authorization: "Bearer {{admin_token}}"
    body:
      title: "Test ticket"
      description: "Created by QA agent"
    capture:
      ticket_id: "body.data.id"
```

Variable interpolation uses `{{variable_name}}` syntax in any string value.

**Why:** This is the only approach that works across arbitrary projects without knowing their database, seed scripts, or internal architecture. If you can use the app, you can test the app.

**Alternative considered:** Direct DB seeding or project-specific seed commands. Faster but ties the QA agent to each project's internals, breaking portability. Also violates the black-box testing principle.

### 5. Scenario file organization: file-move for approval

Scenarios move between directories to change status:
- `scenarios/proposed/` — Designer writes here
- `scenarios/approved/` — Human moves files here to approve
- `scenarios/rejected/` — Human moves files here to reject (optional)

**Why:** Unambiguous. Git-trackable (move = rename in git). No risk of a status field being out of sync with the file location. Simple shell commands to approve: `mv scenarios/proposed/foo.yaml scenarios/approved/`.

### 6. Invocation via shell scripts

`scripts/design.sh <project>` and `scripts/run.sh <project>` are thin wrappers that:
1. Validate the project config exists
2. Set environment variables
3. Invoke Claude Code with the appropriate AGENT.md and project context

**Why:** Minimal ceremony. The scripts handle the boilerplate; Claude Code does the work. No custom CLI framework needed for Phase 1.

### 7. Report format: Markdown, latest + timestamped

Each run produces `reports/<YYYY-MM-DD-HHmm>.md` and overwrites `reports/latest.md`. Reports contain:
- Run metadata (project, timestamp, duration)
- Summary (X passed, Y failed, Z blocked, N errored)
- Per-scenario results with failure details
- Per-spec coverage summary (covered / gap)

No run-over-run diffs in Phase 1. Just the current state.

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                        qa-agent repository                          │
│                                                                     │
│  agents/                                                            │
│  ├── designer/AGENT.md     ← Claude Code reads this                │
│  └── runner/AGENT.md       ← Claude Code reads this                │
│                                                                     │
│  src/                      ← TypeScript tooling                     │
│  ├── config/               ← load + validate config.yaml           │
│  ├── openspec/             ← parse target project's specs           │
│  ├── http/                 ← HTTP client with variable capture      │
│  ├── assertions/           ← structured assertion evaluator         │
│  ├── reporting/            ← markdown report generator              │
│  └── cli/                  ← CLI entry points for agent use         │
│      ├── validate-config.ts                                         │
│      ├── parse-specs.ts                                             │
│      ├── run-scenario.ts   ← execute one scenario, return JSON      │
│      └── generate-report.ts                                         │
│                                                                     │
│  projects/<name>/          ← per-project workspace                  │
│  ├── config.yaml                                                    │
│  ├── scenarios/{proposed,approved,rejected}/                        │
│  ├── state/coverage.json                                            │
│  └── reports/                                                       │
│                                                                     │
│  scripts/                                                           │
│  ├── design.sh             ← invoke Designer                       │
│  └── run.sh                ← invoke Runner                         │
│                                                                     │
│  package.json + tsconfig.json                                       │
└─────────────────────────────────────────────────────────────────────┘
```

**Data flow:**

```
design.sh example
    │
    ▼
Claude Code + designer/AGENT.md
    │
    ├── npx tsx src/cli/validate-config.ts example
    ├── npx tsx src/cli/parse-specs.ts example
    │       └── reads /Users/.../example/openspec/specs/**
    │
    ▼ (Claude reasons about what to test)
    │
    └── writes YAML files to projects/example/scenarios/proposed/

         ┌──────────────────────────┐
         │     Human reviews        │
         │  mv proposed/* approved/ │
         └──────────────────────────┘

run.sh example
    │
    ▼
Claude Code + runner/AGENT.md
    │
    ├── npx tsx src/cli/validate-config.ts example
    ├── starts app (docker compose up / npm run dev)
    ├── waits for health check
    │
    ├── for each approved scenario:
    │   └── npx tsx src/cli/run-scenario.ts example <scenario-file>
    │       ├── executes preconditions (HTTP calls, captures vars)
    │       ├── executes action (HTTP call)
    │       ├── evaluates assertions
    │       └── returns JSON result
    │
    ├── npx tsx src/cli/generate-report.ts example
    │
    └── stops app

```

## Risks / Trade-offs

**[Precondition fragility] → Design scenarios with minimal setup**
API-based preconditions depend on endpoint availability and data state. A single failed setup step blocks the entire scenario. Mitigation: Designer Agent should prefer scenarios with minimal preconditions; Runner reports `blocked` (not `fail`) when setup fails.

**[LLM cost per run] → Mechanical where possible**
Claude Code sessions cost tokens. Mitigation: The TypeScript tooling handles all mechanical work (HTTP, assertions, reports). The LLM is only used for reasoning about what to test (Designer) and orchestrating execution (Runner). The Runner's per-scenario execution is a single CLI call, not an LLM decision.

**[Scenario drift] → Phase 2 concern**
Specs change over time; approved scenarios may become stale. Phase 1 has no staleness detection. Mitigation: Acceptable for now — the Developer knows when specs change because they changed them. Phase 2 adds automated detection.

**[Variable capture brittleness] → Document response shapes in scenarios**
`capture: { token: "body.accessToken" }` assumes a specific response shape. If the target app changes its response format, preconditions break silently. Mitigation: The Runner should validate captures (fail if path doesn't resolve) and report clearly which precondition step failed and why.

**[Claude Code dependency] → Acceptable for v1**
The agents require Claude Code to run. This limits usage to environments where Claude Code is installed. Mitigation: The TypeScript tooling is agent-agnostic — a future standalone CLI could call the same tools without Claude Code.
