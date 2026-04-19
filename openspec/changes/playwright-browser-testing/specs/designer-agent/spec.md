## ADDED Requirements

### Requirement: Designer generates web scenarios for interactive endpoints
The Designer Agent SHALL generate `kind: web` scenarios for spec requirements that describe user interactions: clicking buttons, filling forms, navigating between pages, verifying dynamic content. The Designer SHALL use stable selectors (IDs, data-testid, semantic elements) and include `waitFor` before assertions.

#### Scenario: Designer chooses web for click interaction
- **WHEN** a spec requirement says "clicking the button opens a confirmation dialog"
- **THEN** the Designer SHALL generate a `kind: web` scenario with `click` and `waitFor` steps

#### Scenario: Designer chooses api for JSON endpoint
- **WHEN** a spec requirement describes a JSON API response
- **THEN** the Designer SHALL generate a `kind: api` scenario (unchanged behavior)

#### Scenario: Designer uses stable selectors
- **WHEN** the Designer generates a web scenario
- **THEN** selectors SHALL prefer `#id`, `[data-testid="..."]`, and semantic elements over CSS class names
