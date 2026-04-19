## ADDED Requirements

### Requirement: Element exists assertion
The web assertion engine SHALL support checking whether a DOM element matching a CSS selector exists.

#### Scenario: Element exists — pass
- **WHEN** the page contains `<div id="wizard">` and the assertion is `selector: "#wizard", exists: true`
- **THEN** the assertion SHALL pass

#### Scenario: Element does not exist — pass
- **WHEN** the page does not contain an element matching `#error-banner` and the assertion is `selector: "#error-banner", exists: false`
- **THEN** the assertion SHALL pass

### Requirement: Text contains assertion
The web assertion engine SHALL support checking whether an element's text content contains a substring.

#### Scenario: Text contains — pass
- **WHEN** the page has `<h1>Ticket List</h1>` and the assertion is `selector: "h1", text_contains: "Ticket"`
- **THEN** the assertion SHALL pass

### Requirement: Element count assertion
The web assertion engine SHALL support checking the number of elements matching a selector.

#### Scenario: Element count — pass
- **WHEN** the page has 3 elements matching `.ticket-row` and the assertion is `selector: ".ticket-row", count: 3`
- **THEN** the assertion SHALL pass

### Requirement: Attribute assertion
The web assertion engine SHALL support checking an element's attribute value.

#### Scenario: Attribute equals — pass
- **WHEN** the page has `<a class="active" href="/tickets">` and the assertion is `selector: "a.active", attribute: "href", equals: "/tickets"`
- **THEN** the assertion SHALL pass

### Requirement: URL assertion
The web assertion engine SHALL support checking the current page URL.

#### Scenario: URL contains — pass
- **WHEN** the current URL is `http://localhost:3000/tickets?page=2` and the assertion is `url_contains: "/tickets"`
- **THEN** the assertion SHALL pass

### Requirement: Web assertion result format
Each web assertion SHALL return a result object with `passed`, `description`, `actual`, and `expected` — the same shape as API assertion results.

#### Scenario: Failed assertion includes details
- **WHEN** an element_exists assertion fails (element not found)
- **THEN** the result SHALL contain `passed: false`, `description: "element '#wizard' exists"`, `actual: false`, `expected: true`
