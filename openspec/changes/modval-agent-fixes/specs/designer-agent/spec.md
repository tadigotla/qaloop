## ADDED Requirements

### Requirement: Designer reads project config files for resource discovery
The Designer SHALL read project config/data files (matched by `codebase.config_glob`) to discover real resource names (device names, block IDs, entity names) used by the running application. Test fixtures use synthetic names that may not exist in the running app.

#### Scenario: Designer uses real device names from config
- **WHEN** the target project's demo-config.yaml lists devices `demo_sel`, `demo_kehua`, `demo_sma`
- **THEN** the Designer SHALL use these names in scenarios, not names from test fixtures

#### Scenario: Designer identifies form endpoints
- **WHEN** a route handler uses `param: str = Form(...)` in its signature
- **THEN** the Designer SHALL generate the scenario with `content_type: form` on the action
