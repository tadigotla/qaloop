## MODIFIED Requirements

### Requirement: Runner executes approved scenarios
The Runner Agent SHALL load the project config, start the target application, wait for the ready check, **execute seed_command if configured**, **execute shared setup if setup.yaml exists**, then execute all scenarios in `scenarios/approved/` sequentially.

For each scenario, the Runner SHALL:
1. **Seed the variable context with shared setup captures**
2. Execute scenario-specific preconditions in order via the HTTP client
3. Execute the action via the HTTP client
4. **Store the action response body as `_response` in the variable context**
5. Evaluate all assertions via the assertion engine
6. Record the result: `pass` (all assertions pass), `fail` (any assertion fails), `blocked` (precondition failure), or `error` (runner-level failure such as timeout)
7. **Execute cleanup steps if present (best-effort — failures logged but do not change the recorded result)**
8. Execute teardown if configured

#### Scenario: Runner executes a passing scenario
- **WHEN** the Runner executes a scenario whose preconditions succeed, action returns expected response, and all assertions pass
- **THEN** the scenario result SHALL be `pass`

#### Scenario: Runner handles assertion failure
- **WHEN** the Runner executes a scenario where the action succeeds but one assertion fails
- **THEN** the scenario result SHALL be `fail` with details of which assertion failed and the actual vs expected values

#### Scenario: Runner handles blocked scenario
- **WHEN** a precondition step returns a non-2xx status
- **THEN** the scenario result SHALL be `blocked` with details of which precondition step failed

#### Scenario: Runner passes shared context to each scenario
- **WHEN** shared setup captured `admin_token` and `tenant_id`, and a scenario references `{{admin_token}}` in its action
- **THEN** the Runner SHALL pass the shared variables to the scenario executor and the scenario SHALL resolve `{{admin_token}}` without its own login precondition

#### Scenario: Runner executes seed command before shared setup
- **WHEN** the project config has `setup.seed_command` configured
- **THEN** the Runner SHALL execute the seed command before executing shared setup

#### Scenario: Runner executes cleanup after recording result
- **WHEN** a scenario has a `cleanup` section and the scenario result has been recorded
- **THEN** the Runner SHALL execute the cleanup steps using the variable context (including `_response`)
- **THEN** cleanup failures SHALL be logged but SHALL NOT change the recorded scenario result
