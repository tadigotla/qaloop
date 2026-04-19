## Context

The QA system has two execution paths: the HTTP client for API scenarios and (after Phase 2a) HTML text matching for page content. Neither can test browser interactions — clicking, typing, form submission, navigation, dynamic content loading (HTMX/SSE).

Playwright is the industry standard for browser automation in Node.js. It supports Chromium, Firefox, and WebKit, runs headless, and has a clean async API. Adding it as the browser testing engine is the natural choice.

## Goals / Non-Goals

**Goals:**
- Web scenarios with step-based actions (goto, click, type, waitFor)
- DOM assertions (element exists, text contains, element count, attribute check)
- Mixed runs: api + web scenarios in the same `/qa-run` invocation
- Browser launched once per run, pages created per scenario
- Headless by default, headed mode for debugging

**Non-Goals:**
- Visual regression testing (screenshot comparison)
- Performance testing (page load timing)
- Accessibility testing (ARIA audits)
- Mobile viewport testing
- Multi-browser testing (Chromium only for v1)
- Testing SPAs with client-side routing (React/Vue) — deferred until needed

## Decisions

### 1. Web scenario YAML format

```yaml
scenario_id: webui-launcher--wizard-shown
spec_ref: openspec/specs/webui-launcher/spec.md#startup-wizard
spec_requirement: "Wizard handles the no-active-visit case"
status: proposed
kind: web

action:
  steps:
    - goto: /
    - waitFor: "#wizard"
    - assert:
        selector: "#wizard"
        text_contains: "new visit"
    - assert:
        selector: "#wizard form"
        exists: true
```

Key differences from API scenarios:
- `kind: web` (vs implicit `kind: api`)
- `action.steps` array instead of single HTTP request
- No `method`/`path`/`body` on action — replaced by step-based navigation
- Assertions embedded in steps or at the end
- Preconditions still use HTTP (API calls to set up state) — they share the api executor

### 2. Step types

| Step | Format | What it does |
|------|--------|-------------|
| `goto` | `goto: /path` | Navigate to URL (relative to base_url) |
| `click` | `click: "selector"` | Click an element |
| `type` | `type: { selector: "input#email", text: "test@test.com" }` | Type into an input field |
| `fill` | `fill: { selector: "input#email", value: "test@test.com" }` | Fill a form field (clears first) |
| `submit` | `submit: "form#login"` | Submit a form |
| `waitFor` | `waitFor: "selector"` | Wait for element to appear (with timeout) |
| `wait` | `wait: 1000` | Wait N milliseconds (use sparingly) |
| `assert` | `assert: { ... }` | DOM assertion (see below) |

### 3. Web assertion types

```yaml
# Element exists
- assert:
    selector: "#wizard"
    exists: true

# Element contains text
- assert:
    selector: "h1"
    text_contains: "Tickets"

# Element count
- assert:
    selector: ".ticket-row"
    count: 5

# Element attribute
- assert:
    selector: "a.active"
    attribute: "href"
    equals: "/tickets"

# Current URL
- assert:
    url_contains: "/tickets"

# Current URL exact
- assert:
    url: "/tickets"
```

### 4. Browser lifecycle

```
Runner starts
    │
    ├── API scenarios (existing flow)
    │
    ├── Launch Playwright browser (once)
    │   └── Chromium, headless
    │
    ├── For each web scenario:
    │   ├── Create new browser context (isolated cookies/storage)
    │   ├── Create new page
    │   ├── Execute preconditions (HTTP — reuse API executor)
    │   ├── Execute steps (goto, click, type, waitFor, assert)
    │   ├── Record result (pass/fail/error)
    │   ├── Close page + context
    │   └── Execute cleanup (HTTP — reuse API executor)
    │
    └── Close browser
```

New context per scenario ensures isolation. Browser is reused for speed.

### 5. CLI entry point

```bash
npx tsx src/cli/run-web-scenario.ts <project> <scenario.yaml> [--context '<json>'] [--headed]
```

Returns the same JSON result format as `run-scenario.ts`:
```json
{
  "scenario_id": "...",
  "status": "pass|fail|blocked|error",
  "assertions": [...],
  "duration_ms": 1234
}
```

### 6. Runner dispatching

The Runner reads `kind` from each scenario YAML:
- `kind: api` (or absent) → `npx tsx src/cli/run-scenario.ts`
- `kind: web` → `npx tsx src/cli/run-web-scenario.ts`

Both return the same result JSON format, so report generation works unchanged.

### 7. Preconditions in web scenarios

Web scenarios can still have `preconditions` — they use the existing HTTP executor. This is important: you might need to create a ticket (API call) before testing the ticket detail page (browser).

```yaml
kind: web
preconditions:
  - method: POST
    path: /api/v1/communities/{{community_id}}/tickets
    headers:
      Authorization: "Bearer {{admin_token}}"
    body:
      title: "Test Ticket"
    capture:
      ticket_id: "body.id"
action:
  steps:
    - goto: /tickets/{{ticket_id}}
    - waitFor: ".ticket-detail"
    - assert:
        selector: "h1"
        text_contains: "Test Ticket"
```

## Risks / Trade-offs

**[Playwright is a large dependency (~100MB)] → Dev dependency only**
Only needed when running web scenarios. API-only projects don't need it. Listed as devDependency.

**[Browser tests are slow (~1-5s each)] → Acceptable**
Web scenarios test user-facing flows. 1-5 seconds per scenario is fine for 10-50 web scenarios. API scenarios remain fast.

**[Selector brittleness] → Use data attributes and semantic selectors**
CSS selectors break when UI changes. Designer should prefer stable selectors: `[data-testid="..."]`, `#id`, semantic roles. Avoid fragile selectors like `.css-abc123` or deeply nested paths.

**[Timing/flakiness] → waitFor before assert**
Browser tests are inherently async. Every assertion should be preceded by a `waitFor` to ensure the element is present. The executor applies a default timeout (5s) for all waits.

**[Headed vs headless] → Headless default, `--headed` flag for debugging**
Headless is faster and works in CI. Headed mode helps debug failing scenarios.
