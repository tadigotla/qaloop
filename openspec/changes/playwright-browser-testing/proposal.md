## Why

The QA system can only test JSON API endpoints. 102 Example frontend requirements (sidebar, tables, forms, navigation) and 10 modval HTML requirements (wizard, manifest viewer, guard banner) are untestable because they need browser-level interaction: clicking buttons, filling forms, verifying DOM elements, waiting for navigation.

Phase 2a (html-assertions) unlocks text-presence checks on HTML responses, but can't test interactions — "clicking button X opens dialog Y", "submitting the form redirects to Z", "the sidebar highlights the active page". These require a real browser.

## What Changes

- Add Playwright as a dev dependency
- Create a new **web scenario format** with step-based actions (`goto`, `click`, `type`, `waitFor`, `assert`)
- Create a **web scenario executor** that launches Playwright, executes steps sequentially, and evaluates DOM assertions
- Add new assertion types: `element_exists` (CSS selector), `text_contains` (selector + text), `element_count` (selector + count), `attribute` (selector + attr + value), `url` (current URL matches)
- Scenarios specify `kind: web` to distinguish from `kind: api` (default)
- The Runner handles both kinds in the same run — launches browser once, reuses across web scenarios
- Add `src/cli/run-web-scenario.ts` CLI entry point
- Update Designer SKILL.md with web scenario generation guidance
- Update Runner SKILL.md to handle mixed api+web runs

## Capabilities

### New Capabilities
- `web-scenario-format`: YAML format for browser-based test scenarios with step-based actions and DOM assertions
- `web-scenario-executor`: Playwright-based executor that runs web scenarios — browser lifecycle, step execution, DOM assertion evaluation
- `web-assertions`: DOM assertion types — element_exists, text_contains, element_count, attribute, url

### Modified Capabilities
- `scenario-format`: Add optional `kind` field (default `api`, new value `web`) to distinguish scenario types
- `runner-agent`: Runner detects scenario kind and dispatches to appropriate executor (HTTP or Playwright)
- `designer-agent`: Designer generates web scenarios for HTML endpoints that require interaction

## Impact

- **New dependency**: `playwright` (dev dependency)
- **New files**: `src/web/executor.ts`, `src/web/assertions.ts`, `src/web/steps.ts`, `src/cli/run-web-scenario.ts`
- **Modified**: `src/scenario/schema.ts` (add `kind` field + web action/assertion schemas)
- **Modified**: `.claude/skills/qa-design/SKILL.md`, `.claude/skills/qa-run/SKILL.md`, `AGENTS.md`
- **Setup**: `npx playwright install chromium` required after npm install
