## 1. Designer SKILL.md Updates

- [x] 1.1 Update reconnaissance step 4b: add explicit instruction that schema verification applies to ALL endpoints the Designer uses in a scenario — preconditions AND action — not just the action endpoint
- [x] 1.2 Add explicit rule: schema files on disk are the sole source of truth for field names; NEVER determine field names from live API error responses
- [x] 1.3 Add reconnaissance step for role/permission definitions: read the role seed file (e.g., `src/db/seed/roles.ts`) to learn which roles have which permissions; add `codebase.permissions_path` as optional config hint
- [x] 1.4 Add rule for 403 scenarios: before generating a scenario expecting 403, verify the test user's role actually lacks the required permission in the role definitions; skip and flag if the role has the permission
- [x] 1.5 Update quality checklist: add "Precondition request bodies match their endpoint schemas" and "403 scenarios verified against role/permission data"

## 2. Runner SKILL.md Update

- [x] 2.1 Update Runner workflow: make seed_command execution explicit and mandatory when configured — must run BEFORE shared setup to prevent cross-run DB pollution

## 3. Config Update

- [x] 3.1 Add optional `codebase.permissions_path` to config schema (`src/config/schema.ts`) — string pointing to the role/permission definitions file
- [x] 3.2 Update `projects/example/config.yaml` with `codebase.permissions_path: "src/db/seed/roles.ts"`

## 4. Spec Sync

- [x] 4.1 Sync updated designer-agent and runner-agent specs to `openspec/specs/`

## 5. Fix Broken Scenarios

- [x] 5.1 Fix `approval-rules--create-rule.yaml`: change body fields to camelCase (`entityType`, `level1Role`, `level2Role`) per `approvalRuleSchema` on disk
- [x] 5.2 Fix `user-security--create-user.yaml`: remove `role` field from body per `registerSchema`; add follow-up precondition step to assign role via `POST /api/v1/users/:id/roles` if needed
- [x] 5.3 Fix `procurement--staff-cannot-create.yaml`: change to use `resident` login (who genuinely lacks `purchase_requisitions:create` permission) instead of `staff`
- [x] 5.4 Fix `parcel-governance--delete-parcel-with-units.yaml`: add required fields to property creation (`city`, `state`, `zip`) and unit creation (`unitType`) per `createPropertySchema` and `createUnitSchema`
- [x] 5.5 Verify `work-orders--create.yaml` scenario is correct (it is — failure was from DB pollution, not bad scenario). No changes needed, but confirm it passes after seed

## 6. Validation

- [x] 6.1 Run `/qa-run example` with seed command executing — 28/29 pass. work-orders--create still fails (422) due to intra-run contamination: approval-rules--create-rule runs first and creates a rule that triggers board approval routing for subsequent tickets. Known limitation — requires per-scenario teardown or ordering control (Phase 2)
