## Context

The QA system runs scenarios sequentially in alphabetical order. Scenarios that create persistent data (approval rules, communities, users) leave that data in the database, potentially affecting later scenarios. The `approval-rules--create-rule` scenario creates a global approval rule that changes ticket routing behavior, causing `work-orders--create` to fail with 422.

Re-seeding between every scenario is too slow (~3s per seed × 29 scenarios = 87s). Per-scenario cleanup is the right granularity — each scenario is responsible for cleaning up the data it creates.

## Goals / Non-Goals

**Goals:**
- Scenarios can clean up data they create, after their result is recorded
- The action response body is accessible for cleanup (to get the ID of the created resource)
- Cleanup failures don't affect the scenario result (the test already passed or failed)

**Non-Goals:**
- Scenario ordering or dependency management
- Automatic cleanup detection (Designer explicitly generates cleanup steps)
- Cleanup for precondition-created data (only action-created data needs cleanup in practice)

## Decisions

### 1. `cleanup` section in scenario YAML

```yaml
cleanup:
  - method: DELETE
    path: /api/v1/approval-rules/{{_response.id}}
    headers:
      Authorization: "Bearer {{admin_token}}"
```

Same format as preconditions: `method`, `path`, `headers`, `body`, `capture`. Executes after assertions are evaluated and the result is recorded.

**Why same format as preconditions:** No new syntax to learn. The HTTP client, interpolation, and capture logic all work identically.

### 2. `_response` built-in variable

After executing the action, the response body is stored in the variable context under `_response`. Cleanup steps can reference fields via `{{_response.id}}`, `{{_response.entityType}}`, etc.

This uses the existing dot-notation path resolution — `_response` is just another variable in the context, but its value is the parsed response body object.

**Implementation detail:** The interpolation engine already handles `{{var}}` for string values. For `_response.id`, we need to resolve `_response` to the object, then `.id` from it. This requires a small change to interpolation — when a placeholder contains a dot (e.g., `{{_response.id}}`), resolve it as a path through the context.

**Alternative considered:** Adding `capture` to the action format. Rejected because it's more schema changes and the `_response` approach is more general — any field from the response is accessible without pre-declaring captures.

### 3. Cleanup is best-effort

The executor:
1. Executes preconditions
2. Executes action → stores response as `_response`
3. Evaluates assertions → records result (pass/fail/blocked/error)
4. Executes cleanup steps → logs any failures, does NOT change the recorded result

If cleanup fails, the scenario result stays as-is. The failure is logged so the user can investigate, but the test outcome is not affected.

**Why:** The test already told us whether the app behaves correctly. Cleanup is housekeeping, not testing. A cleanup failure means the next run might have stale data, but that's preferable to marking a passing test as failed because a DELETE returned 404.

## Risks / Trade-offs

**[Cleanup may not cover all side effects] → Acceptable**
A scenario that creates a ticket, transitions it, and adds comments creates multiple resources. The cleanup only needs to undo the *problematic* side effects — not all of them. Tickets left behind don't affect other scenarios; approval rules do.

**[Dot-path interpolation change] → Small, backwards-compatible**
Adding dot-path resolution to `{{_response.id}}` doesn't break existing `{{admin_token}}` interpolation — simple variable names have no dots, so they resolve as before.
