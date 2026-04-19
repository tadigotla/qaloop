## ADDED Requirements

### Requirement: Runner optional pre-flight verification
The Runner Agent MAY run `verify-scenario` on each approved scenario before execution as a pre-flight check. This is optional and does not block execution — it logs warnings for scenarios that may have issues.

#### Scenario: Pre-flight verification warns on issues
- **WHEN** the Runner runs pre-flight verification and a scenario has a body field not matching the schema
- **THEN** the Runner SHALL log the warning but proceed with execution

#### Scenario: Pre-flight verification skipped
- **WHEN** the Runner is invoked without pre-flight verification enabled
- **THEN** it SHALL execute scenarios directly without verification
