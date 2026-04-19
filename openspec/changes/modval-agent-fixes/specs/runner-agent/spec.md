## ADDED Requirements

### Requirement: Executor CLI always returns valid JSON
The `run-scenario.ts` and `run-web-scenario.ts` CLI entry points SHALL always output valid JSON to stdout, even when the executor crashes. Unhandled errors SHALL be caught and returned as `{ status: "error", error: "<message>" }`.

#### Scenario: Executor crash returns error JSON
- **WHEN** the executor encounters an unhandled exception (e.g., invalid YAML, Playwright crash, assertion engine error)
- **THEN** the CLI SHALL output a valid JSON result with `status: "error"` and the error message
- **THEN** the Runner SHALL be able to parse the result and include it in the report
