## ADDED Requirements

### Requirement: Content type field on action and precondition
Actions and preconditions SHALL support an optional `content_type` field with values `"json"` (default) or `"form"`. When `"form"`, the HTTP client SHALL encode the body as `application/x-www-form-urlencoded`.

#### Scenario: Action with form content type
- **WHEN** a scenario action has `content_type: form`
- **THEN** the executor SHALL pass `content_type: "form"` to the HTTP client

#### Scenario: Default content type is json
- **WHEN** a scenario action has no `content_type` field
- **THEN** the executor SHALL use JSON encoding (existing behavior)
