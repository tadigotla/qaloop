## Context

Phase 1 shipped the Designer and Runner agents as AGENT.md files invoked via shell scripts (`scripts/design.sh`, `scripts/run.sh`). These scripts use `claude --print` to spawn one-shot Claude Code sessions. This creates two problems:

1. **UX confusion**: The user is already in Claude Code and has to exit to a separate terminal to run the agents, or can't tell if they're talking to "Claude Code" or "the agent."
2. **Scenario accuracy**: The Designer only reads OpenSpec spec text and guesses endpoint paths and response shapes. It generated `POST /api/v1/auth/register` when the actual endpoint is `POST /api/v1/users`, producing a false negative that a human QA engineer had to catch.

The project already has a working pattern for mode-based skills: `/opsx:explore`, `/opsx:apply`, `/opsx:propose`. These are `.claude/skills/*/SKILL.md` files that transform the current Claude Code session.

## Goals / Non-Goals

**Goals:**
- Agents invocable from within Claude Code as `/qa:design <project>` and `/qa:run <project>`
- Designer reads the target project's route definitions and test files before generating scenarios, eliminating guessed endpoints and response shapes
- Clear identity: user knows when they're interacting with the Designer vs regular Claude Code
- Preserve all existing mechanical tooling (CLI tools, assertion engine, HTTP client, reporting)

**Non-Goals:**
- Changing the CLI tools themselves (they work correctly)
- Changing the scenario YAML format
- Adding web/browser support
- Making agents work outside Claude Code (standalone CLI is a future phase)

## Decisions

### 1. Agents become Claude Code skills

The AGENT.md files become SKILL.md files at `.claude/skills/qa-design/SKILL.md` and `.claude/skills/qa-run/SKILL.md`. The shell scripts are removed.

**Why:** Skills load instructions into the current Claude Code session. The user invokes `/qa:design example` and the Designer runs in-session with full access to Claude Code's tools (Read, Grep, Glob, Bash). No separate process, no context confusion.

**Alternative considered:** Claude Code custom commands (`.claude/commands/`). Commands are simpler but have less control over the agent's behavior — skills allow richer instruction sets with argument handling, which matches what the agents need.

### 2. Designer reconnaissance step: read routes first, then tests

Before generating scenarios, the Designer SHALL:

1. **Read route files** from the target project using `codebase.routes_glob` from config. Grep for route declarations (e.g., `app.get(`, `app.post(`, `router.`) to build a map of actual endpoints: method, path, middleware/guards.

2. **Read test files** from the target project using `codebase.tests_glob` from config. These show actual request shapes, response structures, auth patterns, and setup helpers — a compressed "how this API works" reference.

3. **Cross-reference**: For each spec requirement, match it to actual routes. If no matching route exists, flag it in the design summary rather than guessing a path.

**Why routes first:** Route files are the source of truth for what endpoints exist. Without this, the Designer can only guess from spec language ("register" → `/auth/register`), which is how the bug occurred.

**Why tests second:** Tests show response shapes (`expect(res.json().id)` not `expect(res.json().data.id)`) and auth patterns (`getToken(app, 'platform_admin')` tells you which roles exist). This is cheaper than reading all route handler implementations.

**Alternative considered:** Building a CLI tool that scans routes and outputs a JSON manifest. More deterministic but requires per-framework parsing (Fastify vs Express vs Hono). Letting the LLM read the route files directly is framework-agnostic and handles any routing pattern.

### 3. Config gains optional codebase hints

```yaml
# in projects/<project>/config.yaml
codebase:
  routes_glob: "src/routes/**/*.ts"
  tests_glob: "src/test/**/*.ts"
```

Both fields are optional. If omitted, the Designer uses best-effort discovery (look for common patterns like `src/routes/`, `routes/`, `app/routes/`, etc.).

**Why optional:** New projects might not have these configured yet, and the Designer should still work (with reduced accuracy). But when configured, the Designer can be precise.

### 4. AGENTS.md remains as shared reference

`AGENTS.md` stays in the repo root as the shared context file. Both skills read it at startup for scenario format, assertion types, and CLI tool reference. This avoids duplicating that content in two SKILL.md files.

**Why not inline everything into each SKILL.md:** The scenario format and CLI tool reference is shared between Designer and Runner. Keeping it in one place means updates apply to both.

## Risks / Trade-offs

**[Token cost of reconnaissance] → Bounded by globs**
Reading route and test files costs tokens. Mitigation: the `routes_glob` and `tests_glob` fields scope what gets read. For Example, `src/routes/**/*.ts` is ~13 files, `src/test/**/*.ts` is ~14 files. Manageable. The Designer can also read strategically — grep for route declarations first, then only read files relevant to the specs being covered.

**[Framework-specific route parsing] → LLM handles it**
Different frameworks declare routes differently (`app.get()` vs `router.get()` vs decorator-based). Since the LLM reads the raw source, it handles any pattern. This is more flexible than a deterministic parser but less predictable. Mitigation: if the Designer can't find a matching route, it flags it rather than guessing.

**[Skill.md size] → Keep it focused**
SKILL.md files that are too long get ignored or confuse the agent. Mitigation: the bulk of the reference material stays in AGENTS.md. Each SKILL.md focuses on the workflow steps and constraints specific to that agent.

## Migration Plan

1. Create `.claude/skills/qa-design/SKILL.md` and `.claude/skills/qa-run/SKILL.md`
2. Update `projects/example/config.yaml` with `codebase` fields
3. Update `src/config/schema.ts` to accept optional `codebase` fields
4. Update `AGENTS.md` to reference skill invocation instead of shell scripts
5. Remove `agents/designer/AGENT.md`, `agents/runner/AGENT.md`, `scripts/design.sh`, `scripts/run.sh`
6. Test: invoke `/qa:design example` and verify it reads routes, produces accurate scenarios
