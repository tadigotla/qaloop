## MODIFIED Requirements

### Requirement: Designer reads project specs and proposes scenarios
The Designer Agent SHALL load the project config, parse the target project's OpenSpec specs, perform codebase reconnaissance against the target project's route files, request body schemas, test files, and role/permission definitions, and generate proposed test scenarios as YAML files in `projects/<project>/scenarios/proposed/`.

**After generating each scenario, the Designer SHALL run `verify-scenario` against it. If the verifier reports failures, the Designer SHALL fix the scenario and re-verify until all checks pass before proposing.**

For each requirement found in the specs, the Designer SHALL consider:
- Happy path (primary success flow)
- Error paths explicitly described in the spec
- Boundary conditions implied by the spec (numeric thresholds, time limits, enums)
- Edge cases documented in spec scenarios

The Designer SHALL NOT guess endpoint paths, response shapes, or request body field names. All endpoints, response structures, and request body fields used in scenarios — including in precondition steps — MUST be verified against the target project's route definitions, schema definitions, or test files during reconnaissance.

Schema files on disk are the sole source of truth for field names and casing. The Designer SHALL NEVER determine field names by hitting the live API and reading error messages.

#### Scenario: Designer verifies each scenario before proposing
- **WHEN** the Designer generates a scenario YAML file
- **THEN** it SHALL run `npx tsx src/cli/verify-scenario.ts <project> <scenario-file>` before writing it to `scenarios/proposed/`
- **THEN** if the verifier reports failures, the Designer SHALL fix the issues and re-verify

#### Scenario: Designer generates scenarios for a spec with multiple requirements
- **WHEN** the Designer is run against a project whose spec has 3 requirements with varying complexity
- **THEN** it SHALL produce at least one scenario per requirement, each saved as a separate YAML file in `scenarios/proposed/`
- **THEN** every scenario SHALL pass `verify-scenario` before being proposed

#### Scenario: Designer sets correct spec references
- **WHEN** the Designer generates a scenario for a requirement
- **THEN** the scenario's `spec_ref` field SHALL match the OpenSpec path of the source requirement and `spec_requirement` SHALL contain the requirement text
