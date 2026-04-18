## ADDED Requirements

### Requirement: Runner skill invocation
The Runner Agent SHALL be invocable as a Claude Code skill via `/qa:run <project-name>`. The skill SHALL be defined at `.claude/skills/qa-run/SKILL.md`.

#### Scenario: User invokes Runner skill
- **WHEN** the user runs `/qa:run example` in a Claude Code session
- **THEN** the Runner skill SHALL load, announce itself as "Runner Agent", and begin the execution workflow for the specified project

#### Scenario: Missing project argument
- **WHEN** the user runs `/qa:run` without a project name
- **THEN** the skill SHALL list available projects from the `projects/` directory and ask the user to specify one

#### Scenario: No approved scenarios
- **WHEN** the Runner is invoked for a project with no YAML files in `scenarios/approved/`
- **THEN** the Runner SHALL report that no approved scenarios were found and suggest running the Designer first

### Requirement: Runner reads AGENTS.md for shared context
The Runner skill SHALL read `AGENTS.md` at startup for scenario format, CLI tool references, and shared constraints.

#### Scenario: Shared context loaded
- **WHEN** the Runner skill starts
- **THEN** it SHALL read `AGENTS.md` and use it as reference for CLI tools and scenario format

### Requirement: Runner execution workflow
The Runner skill SHALL follow the same execution workflow as defined in the runner-agent spec:

1. Load project config
2. Start the target application
3. Wait for health check
4. Run seed command if configured
5. Execute each approved scenario via `npx tsx src/cli/run-scenario.ts`
6. Run teardown if configured
7. Stop the target application
8. Generate report via `npx tsx src/cli/generate-report.ts`
9. Print summary to the user

#### Scenario: Full workflow completes successfully
- **WHEN** the Runner is invoked with approved scenarios and the app starts successfully
- **THEN** it SHALL execute all scenarios, generate a report, stop the app, and print the summary with pass/fail counts and report location

### Requirement: Runner constraints preserved
The Runner skill SHALL maintain all constraints from the runner-agent spec:
- SHALL NOT modify scenario files
- SHALL NOT improvise when reality doesn't match the scenario
- SHALL report `blocked` on precondition failures, not `fail`
- SHALL report `error` on runner-level issues, not `fail`
- SHALL stop the app even if scenarios fail

#### Scenario: Constraints are enforced
- **WHEN** the Runner encounters a precondition failure during scenario execution
- **THEN** it SHALL report the scenario as `blocked` and continue to the next scenario (when `on_failure: continue`)
