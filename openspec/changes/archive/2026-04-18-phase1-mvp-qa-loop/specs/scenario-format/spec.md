## ADDED Requirements

### Requirement: Scenario YAML structure
Each scenario SHALL be a single YAML file stored under `projects/<project>/scenarios/<status>/` with the following structure:

- `scenario_id` (string, required): Unique identifier, format `<spec-slug>--<scenario-slug>`
- `spec_ref` (string, required): OpenSpec reference path (e.g., `openspec/specs/auth/spec.md#user-can-login`)
- `spec_requirement` (string, required): Human-readable text of the requirement being tested
- `status` (enum, required): `proposed`, `approved`, or `rejected`
- `designer_notes` (string, optional): Designer Agent's reasoning about why this scenario matters
- `preconditions` (array, optional): Ordered list of setup steps (see Precondition format)
- `action` (object, required): The HTTP request under test (see Action format)
- `assertions` (array, required, min 1): Expected outcomes (see Assertion format)

#### Scenario: Complete scenario file
- **WHEN** a scenario YAML file contains all required fields with valid types
- **THEN** the system SHALL accept it as a valid scenario

#### Scenario: Scenario missing assertions
- **WHEN** a scenario YAML file has an empty `assertions` array
- **THEN** the system SHALL reject it with an error indicating at least one assertion is required

### Requirement: Scenario file naming convention
Scenario files SHALL be named `<spec-slug>--<scenario-slug>.yaml` where both slugs are kebab-case.

#### Scenario: Valid filename
- **WHEN** a scenario file is named `user-auth--login-success.yaml`
- **THEN** the system SHALL accept it as valid

### Requirement: Precondition format
Each precondition step SHALL be an object with:

- `method` (string, required): HTTP method (GET, POST, PUT, PATCH, DELETE)
- `path` (string, required): URL path relative to `base_url`
- `headers` (object, optional): HTTP headers, supports `{{variable}}` interpolation
- `body` (object, optional): Request body, supports `{{variable}}` interpolation in string values
- `capture` (object, optional): Variables to capture from the response, format `{ var_name: "body.path.to.value" }`

Preconditions SHALL execute in order. If any precondition fails (non-2xx status or capture path not found), the scenario result SHALL be `blocked`.

#### Scenario: Precondition with variable capture and interpolation
- **WHEN** a precondition captures `admin_token` from a login response and a subsequent precondition uses `{{admin_token}}` in its Authorization header
- **THEN** the system SHALL interpolate the captured value into the header before sending the request

#### Scenario: Precondition failure blocks scenario
- **WHEN** a precondition step returns a 401 status
- **THEN** the scenario SHALL be marked `blocked` with a message identifying which precondition step failed

### Requirement: Action format
The action object SHALL have:

- `method` (string, required): HTTP method
- `path` (string, required): URL path relative to `base_url`, supports `{{variable}}` interpolation
- `headers` (object, optional): HTTP headers, supports `{{variable}}` interpolation
- `body` (object, optional): Request body, supports `{{variable}}` interpolation in string values

#### Scenario: Action with interpolated path
- **WHEN** an action has `path: "/api/v1/tickets/{{ticket_id}}"` and `ticket_id` was captured in preconditions
- **THEN** the system SHALL interpolate the variable and send the request to the resolved path

### Requirement: Assertion format
Each assertion SHALL be an object with:

- `check` (enum, required): `status`, `body`, or `header`
- For `status`: `expected` (number, required)
- For `body`: `path` (string, required, dot-notation), plus one of: `equals`, `exists` (boolean), `contains` (string), `count` (number), `matches` (regex string)
- For `header`: `name` (string, required), plus one of: `equals`, `contains`

#### Scenario: Status assertion
- **WHEN** an assertion has `check: status` and `expected: 200`
- **THEN** the assertion engine SHALL pass if the response status is 200 and fail otherwise

#### Scenario: Body path assertion with equals
- **WHEN** an assertion has `check: body`, `path: "data.status"`, `equals: "NEW"`
- **THEN** the assertion engine SHALL extract the value at `data.status` from the response JSON and pass if it equals `"NEW"`

#### Scenario: Body path assertion with exists
- **WHEN** an assertion has `check: body`, `path: "data.id"`, `exists: true`
- **THEN** the assertion engine SHALL pass if the path resolves to any non-undefined value in the response JSON
