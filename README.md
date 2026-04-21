# QALoop

**Spec-driven QA with a human in the loop.** Two Claude Code agents and you: a Designer proposes test scenarios from your specs, you approve them, and a Runner executes them against your running app.

QALoop is built for teams using [OpenSpec](https://github.com/Fission-AI/OpenSpec)-formatted specifications. It reads your spec requirements, inspects your route/test code, and produces executable YAML scenarios with explicit assertions — no expression DSL, no brittle snapshots, no LLM-in-the-loop at execution time.

---

## The loop

```
  ┌──────────────────────┐       ┌──────────────┐       ┌─────────────────┐
  │  /qa-design <name>   │──▶────│    Human     │──────▶│  /qa-run <name> │
  │                      │       │              │       │                 │
  │  reads specs + code  │       │  reviews &   │       │  runs approved  │
  │  writes proposed/*   │       │  moves to    │       │  scenarios,     │
  │                      │       │  approved/   │       │  writes report  │
  └──────────────────────┘       └──────────────┘       └─────────────────┘
              ▲                                                   │
              └────────── coverage.json feeds next design ◀───────┘
```

The human gate is deliberate. Agents are good at enumerating scenarios from specs; they are not good at deciding which ones matter, which ones will flake, or which ones test the wrong thing. QALoop keeps that judgment with you.

---

## What QALoop gives you

- **Two Claude Code skills** — `/qa-design <project>` and `/qa-run <project>`
- **Structured scenario YAML** — declarative assertions (`check: status|body|header`), dot-path interpolation, JWT-aware capture
- **Deterministic verifier** — `verify-scenario` catches wrong field names, missing required fields, casing mismatches, and impossible permission checks *before* you run anything
- **Shared setup** — log in once per run, reuse role tokens across every scenario
- **Coverage tracking** — `coverage.json` per project, so the next design round knows what's already covered
- **API + browser testing** — APIs via `fetch`; browser scenarios via Playwright (Chromium, headless)
- **Markdown reports** — per-run and `latest.md`, ready to paste into a PR

## What QALoop is *not*

- Not a CI harness (runs locally, on demand)
- Not a unit-test generator (scope is black-box behavioral testing)
- Not a replacement for QA judgment on severity, UX, or priority
- Not a performance, load, or security tool

---

## Requirements

- Node.js 20+
- A target project with OpenSpec specs under some `openspec/` directory
- [Claude Code](https://docs.claude.com/en/docs/claude-code) (to run the Designer/Runner skills)

## Install

```bash
git clone https://github.com/<you>/qaloop.git
cd qaloop
npm install
npm test     # 68+ tests should pass
```

## Quick start

1. **Create a project workspace.** Copy the shipped example:

   ```bash
   cp -r projects/mock-api projects/myapp
   ```

2. **Edit `projects/myapp/config.yaml`** — point `repo_path` at the target repo, set `base_url`, `app.start_command`, and the code globs.

3. **Add a `setup.yaml`** (optional) if your API needs role logins shared across scenarios.

4. **Design scenarios:**

   ```
   /qa-design myapp
   ```

   The Designer reads your specs and code, then writes proposed YAML under `projects/myapp/scenarios/proposed/`.

5. **Review and approve.** Skim each proposed file. Move the good ones:

   ```bash
   mv projects/myapp/scenarios/proposed/happy-path.yaml \
      projects/myapp/scenarios/approved/
   ```

6. **Run:**

   ```
   /qa-run myapp
   ```

   Results land in `projects/myapp/reports/latest.md`.

> Your own project workspaces under `projects/` are gitignored by default. The `mock-api` example is tracked so you have something to copy from.

---

## Scenario format

A minimal API scenario:

```yaml
scenario_id: user-security--login-success
spec_ref: openspec/specs/user-security/spec.md#email-and-password-authentication
spec_requirement: "Successful login issues access and refresh tokens"
status: proposed

action:
  method: POST
  path: /api/v1/auth/login
  body:
    email: "admin@example.com"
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

Full scenario reference (web scenarios, preconditions, cleanup, capture, built-in vars) lives in [AGENTS.md](AGENTS.md).

---

## Project layout

```
qaloop/
├── src/                         # TypeScript tooling (the engine)
│   ├── cli/                     # validate-config, parse-specs, run-scenario,
│   │                            # run-setup, run-web-scenario, generate-report,
│   │                            # verify-scenario
│   ├── config/                  # Project config loader + Zod schema
│   ├── scenario/                # Scenario executor, schema, shared setup
│   ├── assertions/              # Assertion engine + dot-path resolver
│   ├── http/                    # HTTP client, interpolation, capture (body/jwt/header)
│   ├── reporting/               # Markdown report + coverage state
│   ├── verification/            # Deterministic scenario linter
│   └── web/                     # Playwright-based web runner
│
├── .claude/skills/
│   ├── qa-design/SKILL.md       # Designer Agent instructions
│   └── qa-run/SKILL.md          # Runner Agent instructions
│
├── projects/                    # Project workspaces (mostly gitignored)
│   └── mock-api/                # Shipped example config
│
├── openspec/                    # OpenSpec change history for QALoop itself
├── AGENTS.md                    # Shared context both agents read
└── CLAUDE.md                    # Project conventions for Claude Code
```

## CLI tools

Agents invoke these via `npx tsx src/cli/<tool>.ts`. You can run them by hand too:

| Command                                    | Description                                      |
|--------------------------------------------|--------------------------------------------------|
| `validate-config <project>`                | Load and validate a project config               |
| `parse-specs <project>`                    | Parse OpenSpec specs into structured JSON        |
| `run-scenario <project> <file>`            | Execute one API scenario, print result JSON      |
| `run-web-scenario <project> <file>`        | Execute one web (Playwright) scenario            |
| `run-setup <project>`                      | Run shared setup, emit captured variables        |
| `verify-scenario <project> <file>`         | Lint a scenario against the codebase             |
| `generate-report <project> <results.json>` | Build markdown report + coverage state           |

## Design principles

These are the lessons baked into the system, learned the hard way:

1. **Schema files on disk are the sole source of truth** for field names. Never trust live API error responses — the server may be on a different build.
2. **Schema verification applies to every endpoint** in a scenario, preconditions included.
3. **Check role/permission definitions** before writing 403 scenarios.
4. **Use `{{_timestamp}}`** for fields with unique constraints (emails, codes).
5. **Add `cleanup`** for scenarios that create persistent data.
6. **Shared setup** logs in all roles once per run — respects rate limits.
7. **Run `verify-scenario`** after generating. It's deterministic and catches half the mistakes before you run anything.
8. **Runner must seed** before each run to prevent cross-run DB pollution.

## Contributing

QALoop uses OpenSpec for its own change management. Proposals live in `openspec/changes/`, archived changes in `openspec/changes/archive/`.

Run `npm test` and `npm run build` before sending a PR.

## License

MIT. See [LICENSE](LICENSE).
