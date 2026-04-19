## ADDED Requirements

### Requirement: Designer generates scenarios for HTML endpoints
The Designer Agent SHALL generate scenarios for HTML-returning endpoints using status and body text assertions. For endpoints that return HTML (identified by `response_class=HTMLResponse` in the route decorator or absence of JSON content type), the Designer SHALL use:

- `check: status, expected: 200` for page load verification
- `check: body, path: "", contains: "<text>"` for text presence checks
- `check: body, path: "", matches: "<regex>"` for HTML structure checks

The Designer SHALL prefer checking data values and identifiers (block IDs, entity names) over UI labels that may change with redesigns.

#### Scenario: Designer generates HTML scenario for page load
- **WHEN** a spec requirement says "the page SHALL render block details"
- **THEN** the Designer SHALL generate a scenario with status 200 and body contains assertions checking for expected data values

#### Scenario: Designer identifies HTML endpoints from route decorators
- **WHEN** a route file has `@app.get("/block/{block_id}", response_class=HTMLResponse)`
- **THEN** the Designer SHALL recognize this as an HTML endpoint and use text-based assertions instead of JSON path assertions
