## ADDED Requirements

### Requirement: Evaluate status assertions
The assertion engine SHALL evaluate `check: status` assertions by comparing the HTTP response status code to the `expected` value using strict equality.

#### Scenario: Status matches
- **WHEN** the response status is 200 and the assertion expects 200
- **THEN** the assertion SHALL pass

#### Scenario: Status does not match
- **WHEN** the response status is 401 and the assertion expects 200
- **THEN** the assertion SHALL fail with actual value 401 and expected value 200

### Requirement: Evaluate body assertions
The assertion engine SHALL evaluate `check: body` assertions by extracting a value from the JSON response body using dot-notation `path` and applying the specified check.

Supported checks:
- `equals`: strict equality (===) after JSON type coercion
- `exists`: `true` passes if path resolves to any defined value; `false` passes if path does not resolve
- `contains`: passes if the value (string) contains the substring
- `count`: passes if the value (array) has the specified length
- `matches`: passes if the value (string) matches the regex pattern

#### Scenario: Body equals check passes
- **WHEN** the response body is `{"data": {"status": "NEW"}}` and the assertion is `path: "data.status"`, `equals: "NEW"`
- **THEN** the assertion SHALL pass

#### Scenario: Body nested path resolves
- **WHEN** the response body is `{"data": {"items": [{"id": 1}]}}` and the assertion is `path: "data.items.0.id"`, `equals: 1`
- **THEN** the assertion SHALL pass

#### Scenario: Body exists check on missing path
- **WHEN** the response body is `{"data": {}}` and the assertion is `path: "data.email"`, `exists: true`
- **THEN** the assertion SHALL fail

#### Scenario: Body count check
- **WHEN** the response body is `{"data": [1, 2, 3]}` and the assertion is `path: "data"`, `count: 3`
- **THEN** the assertion SHALL pass

#### Scenario: Body matches regex
- **WHEN** the response body is `{"id": "usr_abc123"}` and the assertion is `path: "id"`, `matches: "^usr_[a-z0-9]+$"`
- **THEN** the assertion SHALL pass

### Requirement: Evaluate header assertions
The assertion engine SHALL evaluate `check: header` assertions by reading the specified response header (case-insensitive lookup) and applying the check.

#### Scenario: Header contains check
- **WHEN** the response has header `content-type: application/json; charset=utf-8` and the assertion is `name: "content-type"`, `contains: "application/json"`
- **THEN** the assertion SHALL pass

#### Scenario: Header missing
- **WHEN** the response does not have the header specified in the assertion
- **THEN** the assertion SHALL fail with a message indicating the header was not present

### Requirement: Assertion result format
Each assertion evaluation SHALL return a result object containing:
- `passed` (boolean)
- `description` (string): the check that was performed
- `actual` (any): the actual value observed
- `expected` (any): the expected value from the assertion

#### Scenario: Failed assertion includes actual and expected
- **WHEN** a status assertion fails (actual 404, expected 200)
- **THEN** the result SHALL contain `passed: false`, `actual: 404`, `expected: 200`
