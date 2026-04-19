## ADDED Requirements

### Requirement: Body assertions support empty path for full-body matching
The assertion engine SHALL support `path: ""` for body assertions. When path is empty, the assertion SHALL operate on the full response body value (string for HTML, object for JSON).

#### Scenario: Contains check on HTML body with empty path
- **WHEN** the response body is an HTML string containing "ui-block-a" and the assertion is `check: body, path: "", contains: "ui-block-a"`
- **THEN** the assertion SHALL pass

#### Scenario: Matches check on HTML body with empty path
- **WHEN** the response body is an HTML string containing `class="ticket-row"` and the assertion is `check: body, path: "", matches: "class=\"ticket-row\""`
- **THEN** the assertion SHALL pass

#### Scenario: Contains check fails on HTML body
- **WHEN** the response body is an HTML string that does NOT contain "nonexistent-text" and the assertion is `check: body, path: "", contains: "nonexistent-text"`
- **THEN** the assertion SHALL fail
