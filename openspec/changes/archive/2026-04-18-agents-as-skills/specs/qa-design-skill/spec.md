## ADDED Requirements

### Requirement: Designer skill invocation
The Designer Agent SHALL be invocable as a Claude Code skill via `/qa:design <project-name>`. The skill SHALL be defined at `.claude/skills/qa-design/SKILL.md`.

#### Scenario: User invokes Designer skill
- **WHEN** the user runs `/qa:design example` in a Claude Code session
- **THEN** the Designer skill SHALL load, announce itself as "Designer Agent", and begin the design workflow for the specified project

#### Scenario: Missing project argument
- **WHEN** the user runs `/qa:design` without a project name
- **THEN** the skill SHALL list available projects from the `projects/` directory and ask the user to specify one

### Requirement: Designer reads AGENTS.md for shared context
The Designer skill SHALL read `AGENTS.md` at startup for scenario format, assertion types, CLI tool references, and shared constraints.

#### Scenario: Shared context loaded
- **WHEN** the Designer skill starts
- **THEN** it SHALL read `AGENTS.md` and use it as reference for scenario YAML structure, assertion format, and available CLI tools

### Requirement: Designer reconnaissance workflow
The Designer skill SHALL follow this workflow in order:

1. Load project config via `npx tsx src/cli/validate-config.ts <project>`
2. Parse specs via `npx tsx src/cli/parse-specs.ts <project>`
3. **Reconnaissance**: Read the target project's route files and test files to learn actual endpoints and response shapes
4. Check existing scenarios in `projects/<project>/scenarios/`
5. Generate proposed scenario YAML files grounded in the reconnaissance findings
6. Write a design summary

#### Scenario: Full workflow executes in order
- **WHEN** the Designer is invoked for a project with specs, route files, and test files
- **THEN** it SHALL execute all six steps in sequence, with reconnaissance occurring before scenario generation

### Requirement: Designer codebase reconnaissance
During reconnaissance, the Designer SHALL:

1. Use `codebase.routes_glob` from the project config to locate route definition files in the target project
2. Read route files and identify actual endpoint declarations: HTTP method, path, middleware/guards
3. Use `codebase.tests_glob` from the project config to locate test files
4. Read test files to learn response shapes, auth patterns, and setup helpers
5. Build a mental map of: endpoint → method → path → required auth → response shape

If `codebase.routes_glob` or `codebase.tests_glob` are not configured, the Designer SHALL attempt best-effort discovery by searching for common route/test directories (`src/routes/`, `routes/`, `src/test/`, `test/`).

#### Scenario: Routes glob configured
- **WHEN** the project config has `codebase.routes_glob: "src/routes/**/*.ts"`
- **THEN** the Designer SHALL read files matching that glob from the target project's `repo_path` and extract endpoint declarations

#### Scenario: Tests glob configured
- **WHEN** the project config has `codebase.tests_glob: "src/test/**/*.ts"`
- **THEN** the Designer SHALL read test files matching that glob to learn response shapes and auth patterns

#### Scenario: Globs not configured — fallback discovery
- **WHEN** the project config has no `codebase` section
- **THEN** the Designer SHALL search for route files in common locations (`src/routes/`, `routes/`, `app/routes/`) and test files in common locations (`src/test/`, `test/`, `tests/`, `__tests__/`)

### Requirement: Designer cross-references specs against routes
When generating a scenario for a spec requirement, the Designer SHALL verify the endpoint exists by checking the route map built during reconnaissance. If no matching route is found, the Designer SHALL flag the requirement in the design summary rather than guessing a path.

#### Scenario: Matching route found
- **WHEN** a spec requirement mentions "user registration" and a route `POST /api/v1/users` exists with `requirePermission('users:create')`
- **THEN** the Designer SHALL use `POST /api/v1/users` as the action path in the scenario

#### Scenario: No matching route found
- **WHEN** a spec requirement mentions an endpoint that does not exist in the route files
- **THEN** the Designer SHALL NOT generate a scenario for it and SHALL flag it in the design summary as "No matching route found — verify implementation status"

#### Scenario: Response shape informed by tests
- **WHEN** existing test files show that `POST /api/v1/communities/:id/tickets` returns `{ id, title, status }` (no `data` wrapper)
- **THEN** the Designer SHALL use `body.id`, `body.title`, `body.status` in assertions, not `body.data.id`
