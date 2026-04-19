## 1. Designer SKILL.md Updates

- [x] 1.1 Add schema reading to reconnaissance step 4b — after grepping for route declarations, also grep for schema definitions (`z.object(`, `import.*Schema`) and read schema files to learn exact field names, casing, required/optional
- [x] 1.2 Add a priority rule to step 6 (Generate scenarios): when writing `body:` sections, use field names from (1) Zod schema, (2) test request body, (3) spec text as last resort — flag if only spec text available
- [x] 1.3 Update the "Rules — MUST follow" section to add: "Every request body field name MUST be verified against the schema or test files — never guess field names or casing"
- [x] 1.4 Update the quality checklist to include: request body field names match schema, required fields present, no extra fields

## 2. Spec Sync

- [x] 2.1 Update `openspec/specs/designer-agent/spec.md` with the new request body accuracy requirements

## 3. Fix Existing Failing Scenarios

- [x] 3.1 Fix `approval-rules--create-rule.yaml` — change body to use `entity_type`, `level1_role`, `level2_role` (snake_case), remove `communityId` and `notificationOnly`
- [x] 3.2 Fix `audit-log--list-logs.yaml` — verify actual response shape from test file and correct the assertion
- [x] 3.3 Fix `work-orders--create.yaml` — verify initial work order status from test file and correct the assertion

## 4. Validation

- [x] 4.1 Run `/qa-run example` — verify all previously failing scenarios now pass
