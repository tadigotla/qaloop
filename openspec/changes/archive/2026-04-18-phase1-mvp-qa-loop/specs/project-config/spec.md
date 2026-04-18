## ADDED Requirements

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

#### Scenario: Valid config loads successfully
- **WHEN** a config.yaml exists at `projects/example/config.yaml` with all required fields
- **THEN** the config loader SHALL return a validated config object with all fields resolved

#### Scenario: Missing required field
- **WHEN** a config.yaml is missing the `base_url` field
- **THEN** the config loader SHALL exit with a non-zero exit code and print an error message naming the missing field

#### Scenario: Invalid kind value
- **WHEN** a config.yaml has `kind: web`
- **THEN** the config loader SHALL exit with a non-zero exit code and print an error indicating `web` is not supported in Phase 1

### Requirement: Config CLI command
The system SHALL provide a CLI command `validate-config` that loads and validates a project config, printing the resolved config as JSON on success or an error message on failure.

#### Scenario: Validate config success
- **WHEN** the user runs `npx tsx src/cli/validate-config.ts example`
- **THEN** the command SHALL print the validated config as JSON to stdout and exit with code 0

#### Scenario: Validate config project not found
- **WHEN** the user runs `npx tsx src/cli/validate-config.ts nonexistent`
- **THEN** the command SHALL print an error indicating the project directory does not exist and exit with code 1
