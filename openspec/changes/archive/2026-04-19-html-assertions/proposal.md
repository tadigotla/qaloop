## Why

The QA system currently marks HTML-returning endpoints as "untestable" — 10 modval requirements and 102 Example frontend requirements are skipped entirely. But most HTML specs only need simple checks: does the page load (200)? Does it contain expected text? Does it have a specific CSS class or element?

The assertion engine already supports `body contains` and `body matches` for string matching. The HTTP client already returns HTML as a raw string. The only gap: the `resolvePath` function returns `undefined` when the body is a string and the path is empty. One line of code unlocks HTML testing for ~50% of untested requirements — no Playwright, no new dependencies.

## What Changes

- Fix `resolvePath` in `src/assertions/path.ts` to return the value as-is when path is empty — allows `check: body, path: "", contains: "expected text"` on HTML responses
- Update Designer SKILL.md to document HTML endpoint testing: use `body contains` and `body matches` for text/element presence checks on HTML responses
- Generate HTML scenarios for modval's flagged requirements (manifest viewer, guard log, wizard, file browser)
- Update AGENTS.md with HTML assertion examples

## Capabilities

### New Capabilities
_(none — extending existing capability)_

### Modified Capabilities
- `assertion-engine`: Support empty path for body assertions — returns full response body for string matching on HTML responses
- `designer-agent`: Designer generates scenarios for HTML endpoints using status + body contains/matches assertions

## Impact

- **Modified**: `src/assertions/path.ts` — 1-line fix for empty path
- **Modified**: `.claude/skills/qa-design/SKILL.md` — HTML testing guidance
- **Modified**: `AGENTS.md` — HTML assertion examples
- **New scenarios**: modval HTML endpoint scenarios
- **Tests**: New test for empty-path body assertion on string body
- **No new dependencies**
