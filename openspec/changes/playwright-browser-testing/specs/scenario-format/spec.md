## ADDED Requirements

### Requirement: Scenario kind field
Scenarios SHALL support an optional `kind` field with values `api` (default) or `web`. When `kind` is absent, the scenario is treated as `api`.

#### Scenario: API scenario without kind field
- **WHEN** a scenario YAML has no `kind` field
- **THEN** the system SHALL treat it as `kind: api` and execute via the HTTP executor

#### Scenario: Web scenario with kind field
- **WHEN** a scenario YAML has `kind: web`
- **THEN** the system SHALL execute it via the Playwright web executor
