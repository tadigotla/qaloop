## Context

The OpenSpec spec format uses `#### Scenario:` blocks within each `### Requirement:` to describe specific test conditions. The `parse-specs` CLI already extracts these scenarios into structured JSON. But the Designer currently treats them as context for understanding the requirement — it reads them but generates only one representative test per requirement.

The spec scenarios are essentially a test plan written by the spec author. The Designer should execute that plan, not summarize it.

## Goals / Non-Goals

**Goals:**
- One test scenario per spec scenario (not per requirement)
- State machine coverage: every valid transition + every invalid transition
- Error path coverage: every documented error code gets a scenario
- Permission coverage: authorized + unauthorized for gated endpoints
- Design summary reports spec-scenario-level coverage gaps

**Non-Goals:**
- Generating scenarios beyond what the spec describes (exploratory testing)
- Combinatorial testing (multiple parameters varying simultaneously)
- Performance or load testing scenarios
- Generating more than one test per spec scenario (one-to-one mapping)

## Decisions

### 1. One-to-one mapping: spec scenario → test scenario

The Designer's parse-specs output already contains scenario names and content:

```json
{
  "name": "Ticket state machine",
  "slug": "openspec/specs/help-desk/spec.md#ticket-state-machine",
  "scenarios": [
    { "name": "Valid state transitions are enforced", "content": "WHEN..." },
    { "name": "Illegal transition returns 422", "content": "WHEN..." },
    { "name": "Cost-based routing on determine_association", "content": "WHEN..." }
  ]
}
```

For each spec scenario, the Designer generates a test scenario YAML file. The scenario ID uses both the requirement slug and the scenario name:

```
help-desk--ticket-state-machine--valid-review-transition.yaml
help-desk--ticket-state-machine--illegal-transition.yaml
help-desk--ticket-state-machine--cost-routing-below-threshold.yaml
```

### 2. Pattern-specific expansion rules

Some spec scenarios describe multiple test conditions in one block. The Designer expands them:

**State machines:** A spec scenario that lists 11 valid transitions generates 11 test scenarios (one per transition), not one summary test.

**Error codes:** A spec scenario that says "returns 400 when X, 404 when Y" generates 2 test scenarios.

**Permission matrices:** A spec scenario about access control generates one test per role that should succeed and one per role that should fail.

### 3. Practical limits

Not every spec scenario maps to an executable test:
- Spec scenarios about database schema → skip (no HTTP test possible)
- Spec scenarios about UI behavior → generate `kind: web` if Playwright can test it, otherwise skip
- Spec scenarios about cron jobs or background processes → skip
- Spec scenarios about internal module design → skip

The Designer flags skipped scenarios in the design summary with the reason.

### 4. Incremental generation

The Designer still skips requirements/scenarios that already have approved or proposed test scenarios. Running `/qa-design` on a project with 55 existing scenarios generates only the missing ones — it doesn't regenerate everything.

## Risks / Trade-offs

**[More scenarios = longer runs] → Acceptable**
Going from 55 to ~150 scenarios adds ~3-5 seconds per run (API scenarios are ~30ms each). Worth it for the coverage.

**[More scenarios = more maintenance] → Spec-driven**
If scenarios are generated from specs, they change when specs change. The maintenance burden is proportional to spec churn, not scenario count.

**[Token cost per design run] → Higher but bounded**
The Designer reads more spec content and generates more YAML. A design run might go from 5 minutes to 15 minutes. Still cheaper than a human QA engineer.
