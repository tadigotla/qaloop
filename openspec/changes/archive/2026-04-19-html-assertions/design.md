## Context

The QA system tests JSON API endpoints. HTML-returning endpoints (pages, views, forms) are flagged as "untestable" and skipped. But many HTML specs only require simple checks that don't need a browser:

- "Page loads successfully" → `status == 200`
- "Page contains text X" → `body contains "X"`
- "Page has element with class Y" → `body matches "class=\"Y\""`
- "Page shows block ID" → `body contains "ui-block-a"`

The infrastructure already handles this — the HTTP client fetches HTML as a string, and the assertion engine has `contains` and `matches` checks for strings. The only blocker: `resolvePath("")` on a string body returns `undefined` instead of the string itself.

## Goals / Non-Goals

**Goals:**
- HTML endpoint scenarios work with existing assertion types (contains, matches)
- Designer knows when and how to write HTML scenarios
- Modval's HTML requirements get test coverage

**Non-Goals:**
- DOM parsing, CSS selector matching, or element tree queries
- JavaScript execution or client-side rendering
- Browser-level interactions (click, type, navigate) — that's Phase 2b
- Testing single-page app behavior (React, Vue) — requires Playwright

## Decisions

### 1. Fix resolvePath for empty path

```typescript
// Before: path "" splits to [""], tries to index into non-object → undefined
// After: path "" returns the value as-is
export function resolvePath(obj: unknown, path: string): unknown {
  if (path === "") return obj;
  // ... rest unchanged
}
```

This enables:
```yaml
assertions:
  - check: body
    path: ""
    contains: "ui-block-a"
```

### 2. HTML assertion patterns

For HTML endpoints, scenarios use three patterns:

**Page loads:** `check: status, expected: 200`

**Page contains text:** `check: body, path: "", contains: "expected text"`

**Page matches pattern:** `check: body, path: "", matches: "class=\"ticket-row\""`

No new assertion types needed. The existing `contains` and `matches` work on the full HTML string.

### 3. Designer guidance

The Designer SKILL.md adds a section explaining when to use HTML assertions:

- If the endpoint returns `response_class=HTMLResponse` (or no JSON content type)
- Use `body contains` for text presence checks
- Use `body matches` for HTML structure checks (CSS classes, element IDs, data attributes)
- Don't try to parse DOM structure — just check if key strings are present
- Prefer text that's unlikely to change (data values, IDs) over UI labels (which may be redesigned)

## Risks / Trade-offs

**[Brittle text matching] → Acceptable for smoke tests**
HTML text matching is less precise than DOM queries. But for smoke tests ("does the page render the right data?"), it's sufficient. Full DOM testing is Phase 2b.

**[False positives from partial matches] → Use specific strings**
`contains: "block"` might match unintended text. Use specific values: `contains: "ui-block-a"` or `contains: "class=\"ticket-row\""`.
