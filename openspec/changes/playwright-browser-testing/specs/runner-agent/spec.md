## ADDED Requirements

### Requirement: Runner dispatches by scenario kind
The Runner SHALL read the `kind` field from each scenario and dispatch to the appropriate executor:
- `kind: api` (or absent) → `npx tsx src/cli/run-scenario.ts`
- `kind: web` → `npx tsx src/cli/run-web-scenario.ts`

Both executors return the same result JSON format, so report generation works unchanged.

#### Scenario: Mixed api and web run
- **WHEN** a run contains 10 API scenarios and 5 web scenarios
- **THEN** the Runner SHALL execute API scenarios via run-scenario.ts and web scenarios via run-web-scenario.ts
- **THEN** all 15 results SHALL appear in the same report

#### Scenario: Run with only API scenarios
- **WHEN** a run contains no web scenarios
- **THEN** the Runner SHALL NOT launch Playwright and SHALL execute normally
