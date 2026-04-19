## 1. Path Resolver Fix

- [x] 1.1 Fix `resolvePath` in `src/assertions/path.ts` — return value as-is when path is empty string
- [x] 1.2 Add tests: empty path on string body returns the string, empty path on object body returns the object, existing path tests still pass

## 2. Documentation

- [x] 2.1 Update Designer SKILL.md — add section on HTML endpoint testing: when to use body contains/matches, how to identify HTML endpoints from route decorators, guidance on choosing stable assertion text
- [x] 2.2 Update AGENTS.md — add HTML assertion examples to the assertions table and scenario format section

## 3. Modval HTML Scenarios

- [x] 3.1 Generate scenarios for modval's HTML endpoints: manifest viewer, guard log viewer, landing page, file browser, wizard display
- [x] 3.2 Verify scenarios pass against running modval (if available) or validate structure

## 4. Validation

- [x] 4.1 Run all existing tests to confirm no regressions from path resolver change
