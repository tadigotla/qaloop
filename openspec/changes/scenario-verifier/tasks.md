## 1. Endpoint Checker

- [x] 1.1 Implement `src/verification/endpoint-checker.ts` — given a project config and an HTTP method + path, grep route files for matching `app.<method>('<path>'` declarations. Return pass/fail with the file location if found.
- [x] 1.2 Handle parameterized paths: `/api/v1/tickets/:id` should match `/api/v1/tickets/{{ticket_id}}`
- [x] 1.3 Write tests for endpoint checker (exact match, parameterized match, missing endpoint)

## 2. Schema Matcher

- [x] 2.1 Implement `src/verification/schema-matcher.ts` — given an endpoint, find the Zod schema file in the route directory, parse field names and required/optional status using regex
- [x] 2.2 Implement schema-to-endpoint mapping: read route handler, find `parseBody(someSchema, ...)`, map to imported schema name, look up in co-located `schemas.ts`
- [x] 2.3 Implement field comparison: compare scenario body fields against schema fields — report extra fields, missing required fields, casing mismatches
- [x] 2.4 Write tests for schema matcher (matching fields, extra field, missing required, casing mismatch, schema not found → warn)

## 3. Response Matcher

- [x] 3.1 Implement `src/verification/response-matcher.ts` — given an endpoint, read the route handler and extract field names from `reply.send({...})` or `reply.code(...).send({...})` patterns
- [x] 3.2 Compare scenario assertion `body.*` paths against extracted response fields
- [x] 3.3 Handle best-effort extraction: emit WARN (not FAIL) when handler response cannot be parsed
- [x] 3.4 Write tests for response matcher (direct send, code+send, unparseable handler → warn)

## 4. Permission Checker

- [x] 4.1 Implement `src/verification/permission-checker.ts` — given a route's `requirePermission('...')` guard and a role name, read the permissions file and check if the role has the permission
- [x] 4.2 Parse role-permission map from seed file (handle the `rolePermissions = { role: [...perms] }` format)
- [x] 4.3 Write tests for permission checker (role lacks permission → pass for 403, role has permission → fail for 403)

## 5. Idempotency Checker

- [x] 5.1 Implement `src/verification/idempotency-checker.ts` — scan scenario body fields for likely unique-constrained names (email, code, name with "unique") and check for `{{_timestamp}}` presence
- [x] 5.2 Write tests for idempotency checker (static email → warn, timestamped email → pass)

## 6. CLI Entry Point

- [x] 6.1 Implement `src/cli/verify-scenario.ts` — load project config, load scenario, run all 5 checks, print results, exit with appropriate code (0/1/2)
- [x] 6.2 Write integration test: run verifier against a known-good scenario (all pass) and a known-bad scenario (failures detected)

## 7. Agent Integration

- [x] 7.1 Update `.claude/skills/qa-design/SKILL.md` — add Step 6b: after generating each scenario, run `verify-scenario`, fix failures, re-verify before proposing
- [x] 7.2 Update `.claude/skills/qa-run/SKILL.md` — add optional pre-flight verification note
- [x] 7.3 Update `AGENTS.md` — add `verify-scenario` to CLI tools table

## 8. Validation

- [x] 8.1 Run verifier against all 55 approved Example scenarios — confirm it catches the known false-positive patterns (document-mgmt response casing, missing precondition fields, wrong permission assumptions) and does not false-flag passing scenarios
