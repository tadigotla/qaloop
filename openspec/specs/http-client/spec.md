## ADDED Requirements

### Requirement: Execute HTTP requests
The HTTP client SHALL execute HTTP requests with configurable method, path, headers, and body. The path SHALL be resolved relative to the project's `base_url`.

#### Scenario: POST request with JSON body
- **WHEN** the client executes a request with method POST, path `/api/v1/auth/login`, and a JSON body
- **THEN** it SHALL send the request to `<base_url>/api/v1/auth/login` with `Content-Type: application/json` and return the response

#### Scenario: GET request with no body
- **WHEN** the client executes a GET request with path `/api/v1/tickets`
- **THEN** it SHALL send the request and return the response status, headers, and body

### Requirement: Variable interpolation
The HTTP client SHALL interpolate `{{variable_name}}` placeholders in path, header values, and body string values using a provided variable context.

#### Scenario: Interpolate path variable
- **WHEN** the path is `/api/v1/tickets/{{ticket_id}}` and the context contains `ticket_id: "abc-123"`
- **THEN** the client SHALL send the request to `<base_url>/api/v1/tickets/abc-123`

#### Scenario: Interpolate header variable
- **WHEN** a header has value `Bearer {{token}}` and the context contains `token: "jwt-xyz"`
- **THEN** the client SHALL send the header with value `Bearer jwt-xyz`

#### Scenario: Interpolate body string values
- **WHEN** the body is `{"parent_id": "{{ticket_id}}"}` and the context contains `ticket_id: "abc-123"`
- **THEN** the client SHALL send the body with `parent_id` set to `"abc-123"`

#### Scenario: Unresolved variable
- **WHEN** a placeholder `{{missing_var}}` appears in the request but is not in the context
- **THEN** the client SHALL return an error indicating the unresolved variable name

### Requirement: Variable capture from response
The HTTP client SHALL support capturing values from the response into the variable context using dot-notation paths.

Capture paths SHALL support:
- `body.<path>`: extract from JSON response body
- `header.<name>`: extract from response header

#### Scenario: Capture from response body
- **WHEN** the capture spec is `{ token: "body.accessToken" }` and the response body is `{"accessToken": "jwt-xyz"}`
- **THEN** the variable context SHALL contain `token: "jwt-xyz"` for subsequent requests

#### Scenario: Capture from nested response body
- **WHEN** the capture spec is `{ id: "body.data.id" }` and the response body is `{"data": {"id": 42}}`
- **THEN** the variable context SHALL contain `id: 42`

#### Scenario: Capture path does not resolve
- **WHEN** the capture spec is `{ token: "body.accessToken" }` and the response body is `{"error": "unauthorized"}`
- **THEN** the client SHALL return an error indicating the capture path `body.accessToken` could not be resolved

### Requirement: Response representation
The HTTP client SHALL return a structured response object containing:
- `status` (number): HTTP status code
- `headers` (object): Response headers as key-value pairs
- `body` (any): Parsed JSON body, or raw string if not JSON

#### Scenario: JSON response
- **WHEN** the server returns a response with `Content-Type: application/json` and body `{"ok": true}`
- **THEN** the response object SHALL have `body` as the parsed object `{ok: true}`

#### Scenario: Non-JSON response
- **WHEN** the server returns a response with `Content-Type: text/plain` and body `"hello"`
- **THEN** the response object SHALL have `body` as the raw string `"hello"`
