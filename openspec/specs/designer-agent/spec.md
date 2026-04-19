## MODIFIED Requirements

### Requirement: Designer reads project specs and proposes scenarios
The Designer Agent SHALL load the project config, parse the target project's OpenSpec specs, **perform codebase reconnaissance against the target project's route files, request body schemas, and test files**, and generate proposed test scenarios as YAML files in `projects/<project>/scenarios/proposed/`.

For each requirement found in the specs, the Designer SHALL consider:
- Happy path (primary success flow)
- Error paths explicitly described in the spec
- Boundary conditions implied by the spec (numeric thresholds, time limits, enums)
- Edge cases documented in spec scenarios

The Designer SHALL NOT guess endpoint paths, response shapes, **or request body field names**. All endpoints, response structures, **and request body fields** used in scenarios MUST be verified against the target project's route definitions, **schema definitions**, or test files during reconnaissance.

#### Scenario: Designer generates scenarios for a spec with multiple requirements
- **WHEN** the Designer is run against a project whose spec has 3 requirements with varying complexity
- **THEN** it SHALL produce at least one scenario per requirement, each saved as a separate YAML file in `scenarios/proposed/`
- **THEN** every endpoint path in the generated scenarios SHALL correspond to an actual route in the target project's codebase

#### Scenario: Designer sets correct spec references
- **WHEN** the Designer generates a scenario for a requirement
- **THEN** the scenario's `spec_ref` field SHALL match the OpenSpec path of the source requirement and `spec_requirement` SHALL contain the requirement text

#### Scenario: Designer uses actual response shapes from codebase
- **WHEN** the Designer generates assertions for a scenario
- **THEN** the response body paths in assertions SHALL reflect the actual response structure observed in the target project's test files or route handlers, not assumptions based on spec text

#### Scenario: Designer uses actual request body field names from schemas
- **WHEN** the Designer generates a scenario with a request body for an endpoint that has a Zod schema (or equivalent validation schema)
- **THEN** the field names in the scenario's `body` SHALL match the exact field names defined in the schema, including casing (e.g., `entity_type` not `entityType`)
- **THEN** all required fields from the schema SHALL be present in the scenario body
- **THEN** fields not defined in the schema SHALL NOT be included in the scenario body

#### Scenario: Designer flags uncertain request body when no schema found
- **WHEN** the Designer cannot find a schema definition or test example for an endpoint's request body
- **THEN** the Designer SHALL add `designer_notes` explaining that field names could not be verified and the scenario body may need review

### Requirement: Designer constraints
The Designer Agent SHALL NOT:
- Write to `scenarios/approved/`, `state/`, or `reports/`
- Invoke the target application under test
- Create scenarios for behaviors not described or implied by the spec
- **Guess endpoint paths that are not verified in the target project's route files**
- **Guess response body structures that are not verified in the target project's test files or route handlers**
- **Guess request body field names or casing that are not verified in the target project's schema definitions or test files**

#### Scenario: Designer does not write to approved directory
- **WHEN** the Designer generates scenarios
- **THEN** all generated files SHALL be in `scenarios/proposed/` only

#### Scenario: Designer does not speculate beyond spec
- **WHEN** a spec is silent on how the system handles a specific edge case
- **THEN** the Designer SHALL either skip that case or mark the scenario with a note: "spec-silent — please confirm"

#### Scenario: Designer does not guess endpoints
- **WHEN** a spec requirement references a capability but no matching route is found in the target project
- **THEN** the Designer SHALL skip scenario generation for that requirement and flag it in the design summary

#### Scenario: Designer does not guess request body fields
- **WHEN** a spec requirement mentions fields using different naming conventions than the actual schema
- **THEN** the Designer SHALL use the field names from the schema, not from the spec text
