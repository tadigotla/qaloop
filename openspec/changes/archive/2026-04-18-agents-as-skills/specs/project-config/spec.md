## MODIFIED Requirements

### Requirement: Project config schema
The system SHALL support a `config.yaml` file per project at `projects/<project-name>/config.yaml` with the following fields:

- `name` (string, required): Project identifier
- `repo_path` (string, required): Absolute path to the target project repository
- `openspec_path` (string, required): Path to OpenSpec directory, relative to `repo_path`
- `kind` (enum, required): `api` (Phase 1 only)
- `app.start_command` (string, required): Shell command to start the application
- `app.working_dir` (string, optional, default `"."`): Working directory relative to `repo_path`
- `app.ready_check.type` (enum, required): `http`
- `app.ready_check.url` (string, required): URL to poll for readiness
- `app.ready_check.timeout_seconds` (number, optional, default `30`)
- `app.stop_command` (string, optional): Command to stop the app; `null` means SIGTERM the process
- `base_url` (string, required): Base URL for test HTTP requests
- `setup.env_file` (string, optional): Path to `.env` file relative to `repo_path`
- `setup.seed_command` (string, optional): Command to seed test data before a run
- `setup.teardown_command` (string, optional): Command to reset state after a run
- `runner.on_failure` (enum, optional, default `continue`): `continue` or `stop`
- `runner.parallel` (boolean, optional, default `false`): Always `false` in Phase 1
- `runner.timeout_per_scenario_seconds` (number, optional, default `60`)
- **`codebase.routes_glob` (string, optional): Glob pattern for route definition files relative to `repo_path`, used by the Designer for endpoint discovery**
- **`codebase.tests_glob` (string, optional): Glob pattern for test files relative to `repo_path`, used by the Designer to learn response shapes and auth patterns**

#### Scenario: Valid config loads successfully
- **WHEN** a config.yaml exists at `projects/example/config.yaml` with all required fields
- **THEN** the config loader SHALL return a validated config object with all fields resolved

#### Scenario: Missing required field
- **WHEN** a config.yaml is missing the `base_url` field
- **THEN** the config loader SHALL exit with a non-zero exit code and print an error message naming the missing field

#### Scenario: Invalid kind value
- **WHEN** a config.yaml has `kind: web`
- **THEN** the config loader SHALL exit with a non-zero exit code and print an error indicating `web` is not supported in Phase 1

#### Scenario: Config with codebase section
- **WHEN** a config.yaml includes `codebase.routes_glob: "src/routes/**/*.ts"` and `codebase.tests_glob: "src/test/**/*.ts"`
- **THEN** the config loader SHALL include those fields in the validated config object

#### Scenario: Config without codebase section
- **WHEN** a config.yaml omits the `codebase` section entirely
- **THEN** the config loader SHALL return a valid config with `codebase` as undefined (no error)
