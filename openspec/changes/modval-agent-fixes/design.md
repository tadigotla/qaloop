## Context

The QA system was built and validated on Example (Fastify + JSON APIs). The first run on modval (FastAPI + mixed JSON/HTML/form endpoints) exposed three tooling gaps. These are portability issues — the system works on one project type but not another.

## Goals / Non-Goals

**Goals:**
- HTTP client supports form-encoded bodies alongside JSON
- Designer discovers real resource names from project config files
- Executors never crash — always return structured JSON results

**Non-Goals:**
- Multipart file upload support (deferred)
- Automatic content-type detection from route decorators (Designer reads manually)
- Supporting arbitrary content types beyond JSON and form

## Decisions

### 1. Form encoding via `content_type` field

Scenarios and preconditions gain an optional `content_type` field:

```yaml
action:
  method: POST
  path: /mark/ui-block-a
  content_type: form
  body:
    mark: "FLAG"
    note: "test note"
```

Values: `"json"` (default, current behavior) or `"form"` (URL-encoded).

When `content_type: form`, the HTTP client:
- Sets `Content-Type: application/x-www-form-urlencoded`
- Encodes the body as `key=value&key2=value2` instead of JSON
- Only encodes top-level string/number/boolean values (no nested objects)

**Why a scenario field, not auto-detection:** Auto-detecting from route decorators (`Form()` vs JSON body) would require Python AST parsing. A scenario field is explicit and framework-agnostic.

### 2. Project config files for resource discovery

The project config gains `codebase.config_glob`:

```yaml
codebase:
  routes_glob: "tools/webui/webui/*.py"
  tests_glob: "tools/webui/tests/*.py"
  config_glob: "*.yaml"    # or "demo-config.yaml"
```

The Designer reads matching files to discover real resource names (device names, block IDs, user accounts, etc.). This supplements test files which use synthetic fixtures.

The Designer SKILL.md adds a reconnaissance step: "Read project config/data files to discover resource names that tests use synthetically."

### 3. Executor error handling — JSON-safe wrapper

Both CLI entry points (`run-scenario.ts`, `run-web-scenario.ts`) wrap their entire execution in a try/catch that guarantees valid JSON output:

```typescript
try {
  // ... normal execution
} catch (err) {
  console.log(JSON.stringify({
    scenario_id: "unknown",
    status: "error",
    assertions: [],
    error: err.message,
    duration_ms: 0,
  }));
  process.exit(2);
}
```

This ensures the Runner can always parse results, even when the executor crashes on unexpected input (HTML bodies, malformed YAML, Playwright errors).

## Risks / Trade-offs

**[Form encoding is lossy for complex bodies] → Only top-level fields**
Form encoding can't represent nested objects. This is fine — form endpoints typically accept flat key-value pairs. If nested form data is needed later, we'd add multipart support.

**[config_glob may match irrelevant files] → Designer uses judgment**
A glob like `*.yaml` may match CI config, Docker compose, etc. The Designer reads the files but uses judgment about which ones contain resource data. This is an LLM strength — pattern recognition in unstructured data.
