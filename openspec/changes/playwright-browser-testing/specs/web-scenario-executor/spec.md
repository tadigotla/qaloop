## ADDED Requirements

### Requirement: Browser lifecycle
The web executor SHALL launch a Playwright Chromium browser (headless by default) and create a new browser context and page per scenario. The browser SHALL be reusable across scenarios within a run.

#### Scenario: Browser launches headless
- **WHEN** the web executor starts
- **THEN** it SHALL launch Chromium in headless mode

#### Scenario: Headed mode via flag
- **WHEN** the `--headed` flag is passed
- **THEN** the browser SHALL launch in headed (visible) mode

#### Scenario: Isolation per scenario
- **WHEN** two web scenarios run sequentially
- **THEN** each SHALL get a fresh browser context (separate cookies, storage)

### Requirement: Step execution
The executor SHALL execute steps sequentially. If any step fails (element not found, navigation error, timeout), the scenario result SHALL be `error` with the step that failed.

#### Scenario: Step failure reports which step failed
- **WHEN** a `click: "#nonexistent"` step fails because the element is not found
- **THEN** the scenario result SHALL be `error` with message identifying the step and selector

### Requirement: Default timeout
All `waitFor` steps and element lookups SHALL use a default timeout of 5 seconds. The timeout SHALL be configurable via `runner.timeout_per_scenario_seconds` in the project config.

#### Scenario: WaitFor times out
- **WHEN** a `waitFor: "#slow-element"` step does not find the element within 5 seconds
- **THEN** the scenario result SHALL be `error` with a timeout message

### Requirement: CLI entry point
The web executor SHALL be invocable via `npx tsx src/cli/run-web-scenario.ts <project> <scenario.yaml> [--context json] [--headed]` and return the same JSON result format as the API executor.

#### Scenario: Web scenario result format matches API
- **WHEN** a web scenario completes
- **THEN** the result JSON SHALL have `scenario_id`, `status`, `assertions`, `duration_ms` — identical to API scenario results
