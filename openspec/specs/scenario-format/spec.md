## MODIFIED Requirements

### Requirement: Precondition format
Each precondition step SHALL be an object with:

- `method` (string, required): HTTP method (GET, POST, PUT, PATCH, DELETE)
- `path` (string, required): URL path relative to `base_url`
- `headers` (object, optional): HTTP headers, supports `{{variable}}` interpolation
- `body` (object, optional): Request body, supports `{{variable}}` interpolation in string values
- `capture` (object, optional): Variables to capture from the response, format `{ var_name: "body.path.to.value" }`

Preconditions SHALL execute in order. If any precondition fails (non-2xx status or capture path not found), the scenario result SHALL be `blocked`.

**Variables from shared setup (setup.yaml) are available in preconditions via `{{variable}}` interpolation without the scenario defining its own capture for those variables.**

#### Scenario: Precondition with variable capture and interpolation
- **WHEN** a precondition captures `admin_token` from a login response and a subsequent precondition uses `{{admin_token}}` in its Authorization header
- **THEN** the system SHALL interpolate the captured value into the header before sending the request

#### Scenario: Precondition failure blocks scenario
- **WHEN** a precondition step returns a 401 status
- **THEN** the scenario SHALL be marked `blocked` with a message identifying which precondition step failed

#### Scenario: Scenario uses shared setup variables in preconditions
- **WHEN** a scenario precondition references `{{community_id}}` and the shared setup captured `community_id`
- **THEN** the system SHALL resolve the variable from shared context without the scenario needing its own community resolution step
