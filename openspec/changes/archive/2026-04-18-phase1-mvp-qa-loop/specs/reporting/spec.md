## ADDED Requirements

### Requirement: Generate run report
After all scenarios have been executed, the reporting system SHALL generate a Markdown report containing:

1. **Run metadata**: project name, timestamp, total duration
2. **Summary line**: X passed, Y failed, Z blocked, N errored
3. **Per-scenario results**: scenario ID, spec reference, result (pass/fail/blocked/error), failure details if applicable
4. **Per-spec coverage**: for each spec requirement, whether it is covered (passing scenario), partial (scenarios exist but some fail), or gap (no approved scenarios)

#### Scenario: Report with mixed results
- **WHEN** a run produces 3 passes, 1 failure, and 1 blocked scenario
- **THEN** the report SHALL show "3 passed, 1 failed, 1 blocked, 0 errored" in the summary and list each scenario with its result

#### Scenario: Report includes failure details
- **WHEN** a scenario fails because an assertion expected status 200 but received 404
- **THEN** the report SHALL include the assertion description, expected value, and actual value under that scenario's result

### Requirement: Report file locations
The reporting system SHALL write reports to:
- `projects/<project>/reports/<YYYY-MM-DD-HHmm>.md` — timestamped report
- `projects/<project>/reports/latest.md` — overwritten with the most recent report

#### Scenario: Report files created
- **WHEN** a run completes at 2026-04-17 14:30
- **THEN** the system SHALL create `reports/2026-04-17-1430.md` and copy its contents to `reports/latest.md`

### Requirement: Coverage state file
The reporting system SHALL update `projects/<project>/state/coverage.json` with the structure:

```json
{
  "project": "<project-name>",
  "updated_at": "<ISO-8601 timestamp>",
  "specs": {
    "<spec-ref>": {
      "requirement": "<requirement text>",
      "scenarios": [
        {
          "id": "<scenario-id>",
          "status": "approved",
          "last_result": "pass|fail|blocked|error",
          "last_run_at": "<ISO-8601 timestamp>"
        }
      ],
      "coverage": "covered|partial|gap"
    }
  }
}
```

#### Scenario: Coverage file reflects current state
- **WHEN** a run completes with 2 passing and 1 failing scenario across 2 spec requirements
- **THEN** `coverage.json` SHALL contain entries for both requirements with correct coverage status

### Requirement: Report generation CLI
The system SHALL provide a CLI command `generate-report` that accepts a project name and a JSON file of scenario results, and produces the report files.

#### Scenario: Generate report from results
- **WHEN** the user runs `npx tsx src/cli/generate-report.ts example results.json`
- **THEN** the command SHALL create the timestamped report and update `latest.md`
