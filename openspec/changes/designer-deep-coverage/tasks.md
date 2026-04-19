## 1. Designer SKILL.md — Exhaustive Coverage Rules

- [x] 1.1 Update Step 6 (Generate scenarios): change from "one scenario per uncovered requirement" to "one scenario per spec scenario block (#### Scenario:) within each uncovered requirement"
- [x] 1.2 Add state machine expansion rule: when a spec scenario lists multiple valid transitions, generate one test per transition; when it lists invalid transitions, generate one test per invalid case
- [x] 1.3 Add CRUD error coverage rule: for each CRUD endpoint, generate happy path + each documented error code (400, 404, 422)
- [x] 1.4 Add permission pair rule: for each permission-gated endpoint, generate authorized (200/201) + unauthorized (403) scenarios, verifying roles from permission definitions
- [x] 1.5 Add skip rule: spec scenarios about database schema, cron jobs, UI-only behavior, or internal module design are skipped and flagged in the design summary
- [x] 1.6 Update scenario naming convention: `<spec-slug>--<requirement-slug>--<scenario-slug>.yaml` to accommodate multiple scenarios per requirement

## 2. Design Summary Update

- [x] 2.1 Update the design summary template in SKILL.md to report spec-scenario-level coverage: total spec scenarios, generated, skipped (with reasons)

## 3. AGENTS.md Update

- [x] 3.1 Update AGENTS.md scenario naming section to show the three-level naming convention

## 4. Validation

- [x] 4.1 Run `/qa-design example` targeting one capability (e.g., help-desk ticket state machine) to verify the Designer generates exhaustive transition scenarios
- [x] 4.2 Run `/qa-run example` to verify the expanded scenarios pass
