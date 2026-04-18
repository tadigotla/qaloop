## ADDED Requirements

### Requirement: Shared setup file format
The system SHALL support a per-project shared setup file at `projects/<project>/setup.yaml`. The file defines common precondition steps that execute once per run.

Each step SHALL have:
- `name` (string, required): Human-readable description of the step
- `method` (string, required): HTTP method
- `path` (string, required): URL path relative to `base_url`, supports `{{variable}}` interpolation
- `headers` (object, optional): HTTP headers, supports `{{variable}}` interpolation
- `body` (object, optional): Request body, supports `{{variable}}` interpolation
- `capture` (object, optional): Variables to capture from the response

Steps execute in order. Variables captured in earlier steps are available to later steps via `{{variable}}` interpolation.

#### Scenario: Valid setup file with login and community resolution
- **WHEN** a setup.yaml contains a login step that captures `admin_token` and a second step that uses `{{admin_token}}` to resolve a community
- **THEN** the system SHALL execute both steps in order and make all captured variables available

#### Scenario: Setup file is optional
- **WHEN** a project has no `setup.yaml` file
- **THEN** the Runner SHALL proceed without shared context, and all scenarios execute with empty initial variable context

### Requirement: Shared setup execution
The Runner SHALL execute the shared setup file once before the scenario loop. If any setup step fails (non-2xx status or capture failure), the entire run SHALL abort with exit code 2 and a clear error identifying which step failed.

#### Scenario: Setup step fails — run aborts
- **WHEN** a shared setup step returns HTTP 401
- **THEN** the Runner SHALL abort the run, report which setup step failed, and exit with code 2

#### Scenario: Setup step capture fails — run aborts
- **WHEN** a shared setup step's capture path does not resolve
- **THEN** the Runner SHALL abort the run with an error identifying the failed capture

### Requirement: Shared variables available to all scenarios
All variables captured during shared setup SHALL be passed to every scenario execution as pre-seeded context. Scenario-specific preconditions MAY override shared variables by capturing a variable with the same name.

#### Scenario: Scenario uses shared variable without own precondition
- **WHEN** a scenario references `{{admin_token}}` in its action headers and has no login precondition
- **THEN** the system SHALL resolve `{{admin_token}}` from the shared setup context

#### Scenario: Scenario overrides shared variable
- **WHEN** a scenario captures `admin_token` in its own preconditions and shared setup also captured `admin_token`
- **THEN** the scenario's captured value SHALL take precedence over the shared setup value
