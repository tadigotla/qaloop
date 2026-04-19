## ADDED Requirements

### Requirement: Verify endpoint existence
The verifier SHALL grep the target project's route files for each endpoint used in the scenario (action + all preconditions). It SHALL match HTTP method and path pattern.

#### Scenario: Action endpoint exists
- **WHEN** the scenario action uses `POST /api/v1/tickets` and the route files contain `app.post('/api/v1/tickets'`
- **THEN** the endpoint check SHALL pass

#### Scenario: Action endpoint does not exist
- **WHEN** the scenario action uses `POST /api/v1/auth/register` and no route file contains that path
- **THEN** the endpoint check SHALL fail with message identifying the missing endpoint

#### Scenario: Precondition endpoint does not exist
- **WHEN** a precondition step uses an endpoint not found in route files
- **THEN** the endpoint check SHALL fail for that precondition step

### Requirement: Verify request body against schema
The verifier SHALL find the Zod schema for each endpoint that receives a request body (action + preconditions), parse the schema's field names and required/optional status, and compare against the scenario's body fields.

#### Scenario: Body fields match schema
- **WHEN** the scenario body has `{ entityType, level1Role }` and the schema defines `entityType: z.string().min(1), level1Role: z.string().min(1)`
- **THEN** the body check SHALL pass

#### Scenario: Extra field not in schema
- **WHEN** the scenario body has `{ email, password, role }` and the schema defines only `{ email, password, firstName, lastName }` with `.strict()`
- **THEN** the body check SHALL fail with message: "Field 'role' not in schema"

#### Scenario: Missing required field
- **WHEN** the scenario body has `{ addressLine1 }` and the schema requires `{ addressLine1, city, state, zip }`
- **THEN** the body check SHALL fail with message listing missing required fields

#### Scenario: Wrong casing
- **WHEN** the scenario body has `{ entity_type }` and the schema defines `{ entityType }`
- **THEN** the body check SHALL fail or warn about casing mismatch

### Requirement: Verify response assertion paths
The verifier SHALL read the route handler's response construction (`reply.send()`, `return`) and extract the top-level field names. It SHALL compare these against the assertion paths in the scenario.

#### Scenario: Assertion path matches response
- **WHEN** the handler sends `{ id, title, status }` and the assertion checks `body.title`
- **THEN** the response check SHALL pass

#### Scenario: Assertion path not in response
- **WHEN** the handler sends `{ document_id, upload_url }` and the assertion checks `body.uploadUrl`
- **THEN** the response check SHALL fail listing the actual response fields

#### Scenario: Handler response cannot be parsed
- **WHEN** the handler uses complex branching or variables to construct the response
- **THEN** the response check SHALL emit a warning, not a failure

### Requirement: Verify permissions for 403 scenarios
When a scenario expects HTTP 403, the verifier SHALL read the route's permission guard and the role seed data to confirm the test user's role actually lacks the required permission.

#### Scenario: Role lacks permission — 403 valid
- **WHEN** the scenario expects 403 for a resident user and the route requires `purchase_requisitions:create` which resident lacks
- **THEN** the permission check SHALL pass

#### Scenario: Role has permission — 403 invalid
- **WHEN** the scenario expects 403 for maintenance_staff and the route requires `purchase_requisitions:create` which maintenance_staff has
- **THEN** the permission check SHALL fail with message: "Role 'maintenance_staff' HAS 'purchase_requisitions:create'"

### Requirement: Check idempotency for unique fields
The verifier SHALL flag request body fields that appear to be unique-constrained (email, code) and use static values without `{{_timestamp}}`.

#### Scenario: Static email flagged
- **WHEN** the scenario body has `email: "test@test.com"` (no `{{_timestamp}}`)
- **THEN** the idempotency check SHALL warn: "Field 'email' has static value — may fail on repeat runs"

#### Scenario: Timestamped email passes
- **WHEN** the scenario body has `email: "qa-{{_timestamp}}@test.com"`
- **THEN** the idempotency check SHALL pass

### Requirement: CLI interface
The verifier SHALL be invocable as `npx tsx src/cli/verify-scenario.ts <project> <scenario-file>` and output pass/fail/warn for each check. Exit code 0 for all pass, 1 for any failure, 2 for verifier-level error.

#### Scenario: All checks pass
- **WHEN** a scenario passes all 5 checks
- **THEN** the CLI SHALL print each check result and exit with code 0

#### Scenario: Some checks fail
- **WHEN** a scenario fails the body check but passes other checks
- **THEN** the CLI SHALL print all results (including the failure detail) and exit with code 1
