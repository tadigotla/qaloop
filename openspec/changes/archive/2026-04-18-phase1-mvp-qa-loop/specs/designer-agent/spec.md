## ADDED Requirements

### Requirement: Designer reads project specs and proposes scenarios
The Designer Agent SHALL load the project config, parse the target project's OpenSpec specs, and generate proposed test scenarios as YAML files in `projects/<project>/scenarios/proposed/`.

For each requirement found in the specs, the Designer SHALL consider:
- Happy path (primary success flow)
- Error paths explicitly described in the spec
- Boundary conditions implied by the spec (numeric thresholds, time limits, enums)
- Edge cases documented in spec scenarios

#### Scenario: Designer generates scenarios for a spec with multiple requirements
- **WHEN** the Designer is run against a project whose spec has 3 requirements with varying complexity
- **THEN** it SHALL produce at least one scenario per requirement, each saved as a separate YAML file in `scenarios/proposed/`

#### Scenario: Designer sets correct spec references
- **WHEN** the Designer generates a scenario for a requirement
- **THEN** the scenario's `spec_ref` field SHALL match the OpenSpec path of the source requirement and `spec_requirement` SHALL contain the requirement text

### Requirement: Designer avoids duplicating existing scenarios
The Designer Agent SHALL compare proposed scenarios against existing scenarios (in all status directories: proposed, approved, rejected) and skip generation for requirements that already have adequate coverage.

#### Scenario: Existing approved scenario prevents duplicate
- **WHEN** the Designer runs and finds an approved scenario for requirement X with matching coverage
- **THEN** it SHALL NOT generate a new proposed scenario for that requirement

#### Scenario: Rejected scenario does not prevent regeneration
- **WHEN** the Designer runs and finds only rejected scenarios for requirement X
- **THEN** it SHALL generate new proposed scenarios for that requirement

### Requirement: Designer writes design summary
After generating scenarios, the Designer Agent SHALL write a `design-summary.md` file in the project directory containing:
- Count of new scenarios proposed
- Count of requirements skipped (already covered)
- Count of requirements where assertions could not be made precise (flagged for human clarification)
- List of proposed scenarios with their spec references

#### Scenario: Design summary after first run
- **WHEN** the Designer runs for the first time against a project with 10 requirements
- **THEN** it SHALL produce a `design-summary.md` listing all proposed scenarios and no skipped requirements

### Requirement: Designer constraints
The Designer Agent SHALL NOT:
- Write to `scenarios/approved/`, `state/`, or `reports/`
- Invoke the target application under test
- Create scenarios for behaviors not described or implied by the spec

#### Scenario: Designer does not write to approved directory
- **WHEN** the Designer generates scenarios
- **THEN** all generated files SHALL be in `scenarios/proposed/` only

#### Scenario: Designer does not speculate beyond spec
- **WHEN** a spec is silent on how the system handles a specific edge case
- **THEN** the Designer SHALL either skip that case or mark the scenario with a note: "spec-silent — please confirm"
