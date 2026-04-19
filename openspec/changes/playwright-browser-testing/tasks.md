## 1. Dependencies + Setup

- [x] 1.1 Add `playwright` as a devDependency in `package.json`
- [x] 1.2 Run `npx playwright install chromium` to install browser binary
- [x] 1.3 Add `playwright` browser cache to `.gitignore` if needed

## 2. Schema Updates

- [x] 2.1 Add optional `kind` field to `scenarioSchema` in `src/scenario/schema.ts` — `z.enum(["api", "web"]).default("api")`
- [x] 2.2 Add `webStepSchema` — union of goto, click, type, fill, submit, waitFor, wait, assert step shapes
- [x] 2.3 Add `webAssertionSchema` — selector, exists, text_contains, count, attribute, url_contains, url
- [x] 2.4 Add `webActionSchema` — `{ steps: z.array(webStepSchema) }`
- [x] 2.5 Make `action` field accept either API action (method+path) or web action (steps) based on `kind`

## 3. Web Assertion Engine

- [x] 3.1 Implement `src/web/assertions.ts` — evaluate DOM assertions against a Playwright page: element_exists, text_contains, element_count, attribute, url_contains, url
- [x] 3.2 Return same `AssertionResult` shape as API assertions: `{ passed, description, actual, expected }`
- [x] 3.3 Write tests for web assertions (mock Playwright page or use in-memory HTML)

## 4. Web Step Executor

- [x] 4.1 Implement `src/web/steps.ts` — execute individual steps: goto (page.goto), click (page.click), type (page.type), fill (page.fill), submit (form.evaluate submit), waitFor (page.waitForSelector), wait (page.waitForTimeout)
- [x] 4.2 Support `{{variable}}` interpolation in step values (URLs, selectors, text)
- [x] 4.3 Default timeout of 5 seconds for waitFor and element lookups
- [x] 4.4 Write tests for step execution

## 5. Web Scenario Executor

- [x] 5.1 Implement `src/web/executor.ts` — launch browser, create context+page per scenario, execute preconditions (HTTP), execute steps (Playwright), record result, close context
- [x] 5.2 Support `--headed` flag for visible browser mode
- [x] 5.3 Store `_response` equivalent for web scenarios (last assert result or page content)
- [x] 5.4 Execute cleanup steps (HTTP) after recording result
- [x] 5.5 Write tests for web executor (using Playwright's test server or local HTML)

## 6. CLI Entry Point

- [x] 6.1 Implement `src/cli/run-web-scenario.ts` — load config, load scenario, launch browser, execute, print JSON result, exit with appropriate code
- [x] 6.2 Accept `--context` and `--headed` flags
- [x] 6.3 Write integration test: run a web scenario against a local test server

## 7. Documentation + Agent Updates

- [x] 7.1 Update `AGENTS.md` — document web scenario format, step types, web assertions, `kind: web`
- [x] 7.2 Update Designer SKILL.md — when to generate web vs api scenarios, stable selector guidance, waitFor-before-assert rule
- [x] 7.3 Update Runner SKILL.md — dispatch by kind, browser lifecycle, `--headed` debug mode
- [x] 7.4 Add `run-web-scenario` to AGENTS.md CLI tools table

## 8. Validation

- [x] 8.1 Generate 3-5 web scenarios for modval (wizard page, manifest viewer, guard log, block detail)
- [x] 8.2 Run web scenarios against running modval — verify pass/fail results are accurate
- [x] 8.3 Run mixed api+web scenario batch — verify report includes both kinds
