## MODIFIED Requirements

### Requirement: Designer reads project specs and proposes scenarios
The Designer Agent SHALL load the project config, parse the target project's OpenSpec specs, perform codebase reconnaissance, and generate proposed test scenarios as YAML files in `projects/<project>/scenarios/proposed/`.

**The Designer SHALL generate one test scenario for each `#### Scenario:` block in the spec, not one per requirement.** Each spec scenario describes a specific WHEN/THEN condition that maps to a distinct test.

For spec scenarios that describe multiple conditions (e.g., a state machine listing 11 transitions), the Designer SHALL expand them into individual test scenarios — one per distinct test path.

The Designer SHALL apply pattern-specific expansion rules:
- **State machines**: one scenario per valid transition + one per documented invalid transition
- **CRUD endpoints**: happy path + each documented error code (400, 404, 422, 403)
- **Permission-gated endpoints**: one scenario for an authorized role (200/201) + one for an unauthorized role (403), verified against role definitions
- **Boundary conditions**: one scenario per documented threshold or limit value

The Designer SHALL skip spec scenarios that are not HTTP-testable (database schema, UI behavior without routes, cron jobs, internal module design) and flag them in the design summary.

#### Scenario: Designer generates scenario for each spec scenario block
- **WHEN** a requirement has 3 `#### Scenario:` blocks
- **THEN** the Designer SHALL generate at least 3 test scenarios, one for each spec scenario

#### Scenario: Designer expands state machine transitions
- **WHEN** a spec scenario lists 11 valid transitions for a state machine
- **THEN** the Designer SHALL generate 11 individual test scenarios, each testing one transition path

#### Scenario: Designer generates both authorized and unauthorized scenarios
- **WHEN** a spec requirement describes a permission-gated endpoint
- **THEN** the Designer SHALL generate one scenario with an authorized role (expecting 200/201) and one with an unauthorized role (expecting 403), after verifying role permissions

#### Scenario: Designer skips non-HTTP spec scenarios
- **WHEN** a spec scenario describes database schema validation or internal module behavior
- **THEN** the Designer SHALL skip it and flag it in the design summary as "not HTTP-testable"

#### Scenario: Designer reports spec-scenario-level coverage
- **WHEN** the Designer writes the design summary
- **THEN** the summary SHALL report: total spec scenarios found, test scenarios generated, spec scenarios skipped (with reasons)
