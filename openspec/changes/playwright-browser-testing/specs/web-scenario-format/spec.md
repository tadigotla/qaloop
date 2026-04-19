## ADDED Requirements

### Requirement: Web scenario YAML structure
Web scenarios SHALL use `kind: web` and replace the single-request `action` with a step-based `action.steps` array. Preconditions, cleanup, and result format remain the same as API scenarios.

#### Scenario: Valid web scenario
- **WHEN** a scenario YAML has `kind: web` and `action.steps` containing goto, waitFor, and assert steps
- **THEN** the system SHALL accept it as a valid web scenario

#### Scenario: Web scenario with preconditions
- **WHEN** a web scenario has HTTP preconditions (to create test data) and step-based action
- **THEN** the system SHALL execute preconditions via HTTP, then execute steps via Playwright

### Requirement: Step types
The web executor SHALL support the following step types: `goto` (navigate), `click` (click element), `type` (type text), `fill` (fill and clear), `submit` (submit form), `waitFor` (wait for element), `wait` (static delay), `assert` (DOM assertion).

#### Scenario: Goto navigates to URL
- **WHEN** a step is `goto: /tickets`
- **THEN** the executor SHALL navigate to `<base_url>/tickets`

#### Scenario: Click clicks an element
- **WHEN** a step is `click: "#submit-btn"`
- **THEN** the executor SHALL click the element matching `#submit-btn`

#### Scenario: WaitFor waits for element
- **WHEN** a step is `waitFor: ".ticket-list"`
- **THEN** the executor SHALL wait up to the default timeout (5s) for the element to appear

#### Scenario: Type enters text
- **WHEN** a step is `type: { selector: "input#email", text: "test@test.com" }`
- **THEN** the executor SHALL type the text into the matching input
