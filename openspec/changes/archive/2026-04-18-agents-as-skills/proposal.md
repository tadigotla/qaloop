## Why

The Designer Agent generated scenarios against nonexistent endpoints (`POST /api/v1/auth/register` instead of the actual `POST /api/v1/users`) because it only reads spec text and guesses routes and response shapes. A human QA engineer validated 8/9 scenarios passed but the 1 failure was a bad scenario, not a real bug — the agent never checked whether the endpoint it was writing tests for actually exists.

Separately, invoking the agents via shell scripts (`./scripts/design.sh example`) is confusing. The user is already in Claude Code and can't tell whether they're talking to Claude Code or to "the agent." The agents should be invocable as `/qa:design example` and `/qa:run example` within the same session — the same pattern already used for `/opsx:explore` and `/opsx:apply`.

## What Changes

- **BREAKING**: Remove `agents/designer/AGENT.md`, `agents/runner/AGENT.md`, `scripts/design.sh`, `scripts/run.sh`
- Create `.claude/skills/qa-design/SKILL.md` — Designer Agent as a Claude Code skill, invocable via `/qa:design <project>`
- Create `.claude/skills/qa-run/SKILL.md` — Runner Agent as a Claude Code skill, invocable via `/qa:run <project>`
- Add a **codebase reconnaissance step** to the Designer: before generating scenarios, it reads the target project's route definitions and existing test files to learn actual endpoints, HTTP methods, request/response shapes, and auth patterns
- Add `codebase.routes_glob` and `codebase.tests_glob` fields to project `config.yaml` so the Designer knows where to find route and test files in the target project
- Update `AGENTS.md` to reflect the new invocation model
- Remove the `agents/` and `scripts/` directories

## Capabilities

### New Capabilities
- `qa-design-skill`: Claude Code skill definition for the Designer Agent — includes codebase reconnaissance workflow, spec-to-scenario generation, and design summary output
- `qa-run-skill`: Claude Code skill definition for the Runner Agent — includes app lifecycle management, scenario execution orchestration, and report generation

### Modified Capabilities
- `designer-agent`: Adding codebase reconnaissance requirement — Designer SHALL read target project route files and test files before generating scenarios, and SHALL NOT guess endpoint paths or response shapes
- `project-config`: Adding `codebase.routes_glob` and `codebase.tests_glob` optional fields to the config schema

## Impact

- **Files removed**: `agents/designer/AGENT.md`, `agents/runner/AGENT.md`, `scripts/design.sh`, `scripts/run.sh`
- **Files created**: `.claude/skills/qa-design/SKILL.md`, `.claude/skills/qa-run/SKILL.md`
- **Files modified**: `AGENTS.md`, `src/config/schema.ts` (add codebase fields), `projects/example/config.yaml` (add routes/tests globs)
- **User workflow change**: `./scripts/design.sh example` → `/qa:design example`, `./scripts/run.sh example` → `/qa:run example`
