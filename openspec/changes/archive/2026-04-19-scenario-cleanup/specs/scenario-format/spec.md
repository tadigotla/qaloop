## ADDED Requirements

### Requirement: Cleanup format
Each scenario MAY include an optional `cleanup` section containing an ordered list of steps that execute after assertions are evaluated and the result is recorded.

Each cleanup step SHALL have the same format as a precondition:
- `method` (string, required): HTTP method
- `path` (string, required): URL path relative to `base_url`, supports `{{variable}}` interpolation
- `headers` (object, optional): HTTP headers, supports `{{variable}}` interpolation
- `body` (object, optional): Request body, supports `{{variable}}` interpolation

Cleanup steps have access to all variables from shared setup, preconditions, and the `_response` built-in variable.

#### Scenario: Cleanup deletes created resource
- **WHEN** a scenario creates an approval rule and has a cleanup step `DELETE /api/v1/approval-rules/{{_response.id}}`
- **THEN** the cleanup step SHALL execute after the scenario result is recorded
- **THEN** the created approval rule SHALL be deleted

#### Scenario: Cleanup failure does not affect scenario result
- **WHEN** a scenario passes all assertions but a cleanup step fails (e.g., DELETE returns 404)
- **THEN** the scenario result SHALL remain `pass`
- **THEN** the cleanup failure SHALL be logged

#### Scenario: Cleanup is optional
- **WHEN** a scenario has no `cleanup` section
- **THEN** the executor SHALL skip cleanup and proceed normally

### Requirement: Action response available as _response
After executing the action, the executor SHALL store the parsed response body in the variable context as `_response`. This allows cleanup steps and future extensions to reference fields from the action response.

Variable interpolation SHALL support dot-path resolution for context variables: `{{_response.id}}` resolves by looking up `_response` in the context (an object), then extracting `.id` from it.

#### Scenario: _response variable available in cleanup
- **WHEN** the action returns `{ "id": "abc-123", "status": "DRAFT" }` and a cleanup step uses `{{_response.id}}`
- **THEN** the system SHALL resolve `{{_response.id}}` to `"abc-123"`

#### Scenario: _response variable with nested path
- **WHEN** the action returns `{ "data": { "id": "xyz" } }` and a cleanup step uses `{{_response.data.id}}`
- **THEN** the system SHALL resolve `{{_response.data.id}}` to `"xyz"`
