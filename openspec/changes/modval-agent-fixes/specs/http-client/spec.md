## ADDED Requirements

### Requirement: Form-encoded request body support
The HTTP client SHALL support sending request bodies as `application/x-www-form-urlencoded` when `content_type` is `"form"`. Top-level body fields SHALL be encoded as `key=value&key2=value2`.

#### Scenario: Form body sent correctly
- **WHEN** a request has `content_type: "form"` and body `{ mark: "FLAG", note: "test" }`
- **THEN** the HTTP client SHALL set `Content-Type: application/x-www-form-urlencoded` and encode the body as `mark=FLAG&note=test`

#### Scenario: JSON body unchanged when content_type absent
- **WHEN** a request has no `content_type` field and a body object
- **THEN** the HTTP client SHALL send JSON with `Content-Type: application/json` (existing behavior)
