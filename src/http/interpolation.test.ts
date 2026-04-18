import { describe, it, expect } from "vitest";
import { interpolateString, interpolateValue } from "./interpolation.js";

describe("interpolateString", () => {
  it("replaces placeholders with context values", () => {
    const result = interpolateString("Bearer {{token}}", { token: "jwt-xyz" });
    expect(result).toBe("Bearer jwt-xyz");
  });

  it("replaces multiple placeholders", () => {
    const result = interpolateString("/api/{{version}}/{{resource}}", {
      version: "v1",
      resource: "tickets",
    });
    expect(result).toBe("/api/v1/tickets");
  });

  it("throws on unresolved variable", () => {
    expect(() => interpolateString("{{missing}}", {})).toThrow(
      "Unresolved variable: {{missing}}"
    );
  });

  it("returns string unchanged when no placeholders", () => {
    const result = interpolateString("no vars here", {});
    expect(result).toBe("no vars here");
  });

  it("resolves dot-path variables", () => {
    const result = interpolateString("/api/rules/{{_response.id}}", {
      _response: { id: "abc-123", status: "ACTIVE" },
    });
    expect(result).toBe("/api/rules/abc-123");
  });

  it("resolves nested dot-path variables", () => {
    const result = interpolateString("{{_response.data.id}}", {
      _response: { data: { id: "xyz" } },
    });
    expect(result).toBe("xyz");
  });

  it("throws on unresolved dot-path variable", () => {
    expect(() =>
      interpolateString("{{_response.missing}}", {
        _response: { id: "abc" },
      })
    ).toThrow("Unresolved variable: {{_response.missing}}");
  });

  it("mixes simple and dot-path variables", () => {
    const result = interpolateString(
      "Bearer {{token}} for {{_response.id}}",
      { token: "jwt", _response: { id: "123" } }
    );
    expect(result).toBe("Bearer jwt for 123");
  });
});

describe("interpolateValue", () => {
  it("interpolates nested objects", () => {
    const result = interpolateValue(
      { parent_id: "{{id}}", nested: { name: "{{name}}" } },
      { id: "123", name: "test" }
    );
    expect(result).toEqual({ parent_id: "123", nested: { name: "test" } });
  });

  it("interpolates arrays", () => {
    const result = interpolateValue(["{{a}}", "{{b}}"], { a: "1", b: "2" });
    expect(result).toEqual(["1", "2"]);
  });

  it("passes non-string values through", () => {
    const result = interpolateValue({ count: 5, flag: true }, {});
    expect(result).toEqual({ count: 5, flag: true });
  });
});
