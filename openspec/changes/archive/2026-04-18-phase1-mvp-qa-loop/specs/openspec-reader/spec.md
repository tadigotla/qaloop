## ADDED Requirements

### Requirement: Parse OpenSpec specs directory
The system SHALL read a target project's OpenSpec `specs/` directory and produce a structured list of capabilities and their requirements.

For each capability directory (`specs/<capability-name>/spec.md`), the parser SHALL extract:
- Capability name (from directory name)
- All requirements (identified by `### Requirement:` headers)
- Requirement text (content between requirement header and next requirement or end of file)
- All scenarios per requirement (identified by `#### Scenario:` headers)
- A stable reference identifier: `openspec/specs/<capability-name>/spec.md#<requirement-slug>`

#### Scenario: Parse specs from Example project
- **WHEN** the parser is pointed at a project with 37 capability specs
- **THEN** it SHALL return a structured array with one entry per capability, each containing its requirements and scenarios

#### Scenario: Empty specs directory
- **WHEN** the parser is pointed at a project with an empty `specs/` directory
- **THEN** it SHALL return an empty array and exit successfully

#### Scenario: Malformed spec file
- **WHEN** a spec file exists but contains no `### Requirement:` headers
- **THEN** the parser SHALL include the capability with an empty requirements array and log a warning

### Requirement: Parse specs CLI command
The system SHALL provide a CLI command `parse-specs` that outputs the parsed spec structure as JSON.

#### Scenario: Parse specs output
- **WHEN** the user runs `npx tsx src/cli/parse-specs.ts example`
- **THEN** the command SHALL print the parsed specs as JSON to stdout, with each capability listing its requirements and scenarios

#### Scenario: Parse specs with invalid project
- **WHEN** the user runs `npx tsx src/cli/parse-specs.ts nonexistent`
- **THEN** the command SHALL print an error and exit with code 1
