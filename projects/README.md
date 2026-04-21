# Projects

Each subdirectory here is a **project workspace** — the per-project config, setup, scenarios, state, and reports that QALoop uses to test one target repo.

The shipped `mock-api/` workspace is a minimal reference config. Your own project workspaces live here too, but are **ignored by git by default** (see the root `.gitignore`) so you can keep private configs, setup credentials, and generated scenarios out of source control.

## Layout

```
projects/<name>/
├── config.yaml       # Project config (target repo path, base URL, globs)
├── setup.yaml        # Optional: shared preconditions run once per run
├── scenarios/
│   ├── proposed/     # Designer agent writes here
│   ├── approved/     # You move approved scenarios here
│   └── rejected/     # You move rejected scenarios here
├── state/
│   └── coverage.json # Generated — tracks coverage across runs
└── reports/
    ├── latest.md
    └── <timestamp>.md
```

To add a project: copy `mock-api/config.yaml`, edit the fields for your target repo, then run `/qa-design <name>`.
