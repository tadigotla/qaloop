## Why

There is no QA system in place. As projects like Example grow — more specs, more endpoints, more state machines — manual validation doesn't scale, and hiring a QA team is not the plan. We need an automated, spec-driven QA system that reads OpenSpec specifications and validates running applications against them, with a human in the approval loop.

This is Phase 1: build the minimum viable end-to-end loop for API projects. Design scenarios from specs, review them, execute them, get a report. Once this works on Example, it works on any API project with OpenSpec specs.

## What Changes

- Scaffold the `qa-agent` repository structure (agents, skills, projects, scripts)
- Implement project configuration loading and validation (`config.yaml` per project)
- Implement OpenSpec spec parsing (read `specs/` directories from target projects)
- Build the **Designer Agent** — reads OpenSpec specs, diffs against existing scenarios, proposes test scenario YAML files with structured assertions
- Build the **Runner Agent** — executes approved scenarios via HTTP against a running app, evaluates assertions, generates reports
- Build the **assertion engine** — TypeScript library that evaluates structured YAML assertions (status codes, JSON body paths, headers) deterministically, no LLM needed
- Build the **HTTP client** — executes scenario actions and precondition setup steps, captures responses
- Build the **reporting system** — generates markdown run reports with pass/fail/blocked/error breakdown
- Wire up invocation scripts (`design.sh`, `run.sh`) for CLI-based workflow
- Create Example project configuration as the reference validation target

## Capabilities

### New Capabilities
- `project-config`: Load, validate, and expose per-project `config.yaml` (repo path, OpenSpec location, app startup, base URL, runner behavior)
- `openspec-reader`: Parse OpenSpec `specs/` directories from target projects into structured requirement data for scenario generation
- `scenario-format`: YAML scenario file format — preconditions as API calls with variable capture, actions, structured assertions, spec traceability
- `designer-agent`: Claude Code agent that reads specs, identifies coverage gaps, and proposes test scenarios to `scenarios/proposed/`
- `runner-agent`: Claude Code agent that executes approved scenarios via HTTP, evaluates assertions mechanically, and writes reports
- `assertion-engine`: TypeScript library for deterministic evaluation of structured assertions (status, body path, header checks)
- `http-client`: HTTP client for executing scenario actions and API-based precondition setup with variable interpolation
- `reporting`: Markdown report generation — run metadata, pass/fail summary, per-scenario results, per-spec coverage

### Modified Capabilities
_(none — greenfield project)_

## Impact

- **New repository structure**: Full scaffolding per `qa-agent-spec.md` section 4
- **Dependencies**: TypeScript runtime (tsx), YAML parser, HTTP client library, JSON path evaluation
- **External**: Reads from target project repos (filesystem access to OpenSpec specs); starts and stops target apps via shell commands; sends HTTP requests to running apps
- **Example integration**: Requires Example's `docker compose up` (or at minimum `db` + `app` services) and a test-suitable environment
