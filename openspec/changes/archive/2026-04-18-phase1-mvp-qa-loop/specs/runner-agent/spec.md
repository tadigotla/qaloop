## ADDED Requirements

### Requirement: Runner executes approved scenarios
The Runner Agent SHALL load the project config, start the target application, wait for the ready check, then execute all scenarios in `scenarios/approved/` sequentially.

For each scenario, the Runner SHALL:
1. Execute preconditions in order via the HTTP client
2. Execute the action via the HTTP client
3. Evaluate all assertions via the assertion engine
4. Record the result: `pass` (all assertions pass), `fail` (any assertion fails), `blocked` (precondition failure), or `error` (runner-level failure such as timeout)
5. Execute teardown if configured

#### Scenario: Runner executes a passing scenario
- **WHEN** the Runner executes a scenario whose preconditions succeed, action returns expected response, and all assertions pass
- **THEN** the scenario result SHALL be `pass`

#### Scenario: Runner handles assertion failure
- **WHEN** the Runner executes a scenario where the action succeeds but one assertion fails
- **THEN** the scenario result SHALL be `fail` with details of which assertion failed and the actual vs expected values

#### Scenario: Runner handles blocked scenario
- **WHEN** a precondition step returns a non-2xx status
- **THEN** the scenario result SHALL be `blocked` with details of which precondition step failed

### Requirement: Runner starts and stops the target app
The Runner Agent SHALL start the target application using the `app.start_command` from the project config, wait for the `app.ready_check` to succeed, and stop the application after all scenarios have been executed.

#### Scenario: App starts and becomes ready
- **WHEN** the Runner starts the app and the health check returns 200 within `timeout_seconds`
- **THEN** the Runner SHALL proceed to execute scenarios

#### Scenario: App fails to become ready
- **WHEN** the Runner starts the app and the health check does not return 200 within `timeout_seconds`
- **THEN** the Runner SHALL stop the app, report a runner-level error, and exit with code 2

### Requirement: Runner honors on_failure configuration
When `runner.on_failure` is `continue`, the Runner SHALL execute all scenarios regardless of individual failures. When `stop`, the Runner SHALL halt after the first failure.

#### Scenario: Continue on failure
- **WHEN** `on_failure` is `continue` and scenario 2 of 5 fails
- **THEN** the Runner SHALL continue executing scenarios 3, 4, and 5

#### Scenario: Stop on failure
- **WHEN** `on_failure` is `stop` and scenario 2 of 5 fails
- **THEN** the Runner SHALL skip scenarios 3, 4, and 5 and proceed to reporting

### Requirement: Runner honors scenario timeout
The Runner SHALL enforce `runner.timeout_per_scenario_seconds` per scenario. If a scenario exceeds the timeout, its result SHALL be `error` with a timeout message.

#### Scenario: Scenario exceeds timeout
- **WHEN** a scenario's preconditions + action + assertions take longer than `timeout_per_scenario_seconds`
- **THEN** the scenario result SHALL be `error` with message indicating timeout

### Requirement: Runner constraints
The Runner Agent SHALL NOT:
- Modify scenario files
- Adapt or improvise when reality doesn't match the scenario
- Evaluate assertions with any tolerance ("close enough" is not a pass)

#### Scenario: Runner does not modify scenario files
- **WHEN** the Runner executes a scenario
- **THEN** the scenario YAML file SHALL remain unchanged after execution

### Requirement: Runner updates coverage state
After executing all scenarios, the Runner SHALL update `state/coverage.json` with per-spec, per-requirement coverage status:
- `covered`: at least one passing scenario
- `partial`: scenarios exist but some fail
- `gap`: no approved scenarios for this requirement

#### Scenario: Coverage state after mixed results
- **WHEN** the Runner executes 3 scenarios: 2 pass (for requirements A and B) and 1 fails (for requirement C)
- **THEN** `coverage.json` SHALL show requirements A and B as `covered` and requirement C as `partial`

### Requirement: Runner exit codes
The Runner SHALL exit with:
- `0`: all scenarios pass
- `1`: any scenario has result `fail` or `error`
- `2`: runner-level failure (app didn't start, config invalid)

#### Scenario: Exit code on all pass
- **WHEN** all executed scenarios pass
- **THEN** the Runner SHALL exit with code 0

#### Scenario: Exit code on any failure
- **WHEN** at least one scenario fails
- **THEN** the Runner SHALL exit with code 1
