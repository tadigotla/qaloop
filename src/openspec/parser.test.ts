import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { parseSpecs } from "./parser.js";

const testDir = resolve("/tmp", "qa-agent-parser-test");

beforeEach(() => {
  mkdirSync(resolve(testDir, "openspec", "specs"), { recursive: true });
});

afterEach(() => {
  rmSync(testDir, { recursive: true, force: true });
});

describe("parseSpecs", () => {
  it("parses multiple capabilities with requirements and scenarios", () => {
    const specDir = resolve(testDir, "openspec", "specs", "auth");
    mkdirSync(specDir, { recursive: true });
    writeFileSync(
      resolve(specDir, "spec.md"),
      `## ADDED Requirements

### Requirement: User can login
The system SHALL allow users to login.

#### Scenario: Valid credentials
- **WHEN** user provides valid email and password
- **THEN** system returns a JWT token

#### Scenario: Invalid credentials
- **WHEN** user provides wrong password
- **THEN** system returns 401

### Requirement: User can logout
The system SHALL allow users to logout.

#### Scenario: Successful logout
- **WHEN** user sends POST /logout with valid token
- **THEN** system revokes the token
`
    );

    const ticketDir = resolve(testDir, "openspec", "specs", "tickets");
    mkdirSync(ticketDir, { recursive: true });
    writeFileSync(
      resolve(ticketDir, "spec.md"),
      `### Requirement: Create ticket
Users SHALL be able to create tickets.

#### Scenario: Create ticket success
- **WHEN** user sends POST /tickets
- **THEN** system creates the ticket
`
    );

    const result = parseSpecs(testDir, "openspec/");

    expect(result).toHaveLength(2);

    const auth = result.find((c) => c.name === "auth")!;
    expect(auth.requirements).toHaveLength(2);
    expect(auth.requirements[0].name).toBe("User can login");
    expect(auth.requirements[0].scenarios).toHaveLength(2);
    expect(auth.requirements[1].name).toBe("User can logout");
    expect(auth.requirements[1].scenarios).toHaveLength(1);

    const tickets = result.find((c) => c.name === "tickets")!;
    expect(tickets.requirements).toHaveLength(1);
  });

  it("returns empty array for empty specs directory", () => {
    const result = parseSpecs(testDir, "openspec/");
    expect(result).toEqual([]);
  });

  it("returns empty array when specs dir does not exist", () => {
    const result = parseSpecs("/tmp/nonexistent-qa-test", "openspec/");
    expect(result).toEqual([]);
  });

  it("warns on spec file with no requirements", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const specDir = resolve(testDir, "openspec", "specs", "empty-cap");
    mkdirSync(specDir, { recursive: true });
    writeFileSync(resolve(specDir, "spec.md"), "# Some content\nNo requirements here.");

    const result = parseSpecs(testDir, "openspec/");
    expect(result).toHaveLength(1);
    expect(result[0].requirements).toHaveLength(0);
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining("contains no requirements")
    );
    warnSpy.mockRestore();
  });

  it("generates stable reference IDs", () => {
    const specDir = resolve(testDir, "openspec", "specs", "my-feature");
    mkdirSync(specDir, { recursive: true });
    writeFileSync(
      resolve(specDir, "spec.md"),
      `### Requirement: User Can Export Data
The system SHALL allow export.

#### Scenario: Export works
- **WHEN** user clicks export
- **THEN** CSV is downloaded
`
    );

    const result = parseSpecs(testDir, "openspec/");
    expect(result[0].requirements[0].slug).toBe(
      "openspec/specs/my-feature/spec.md#user-can-export-data"
    );
  });
});
