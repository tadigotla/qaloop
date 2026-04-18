import { describe, it, expect } from "vitest";
import { captureVariables } from "./capture.js";
import type { HttpResponse } from "./client.js";

function makeResponse(overrides: Partial<HttpResponse> = {}): HttpResponse {
  return {
    status: 200,
    headers: { "content-type": "application/json" },
    body: { accessToken: "jwt-xyz", data: { id: 42 } },
    ...overrides,
  };
}

describe("captureVariables", () => {
  it("captures from response body", () => {
    const result = captureVariables(
      { token: "body.accessToken" },
      makeResponse(),
      {}
    );
    expect(result.token).toBe("jwt-xyz");
  });

  it("captures from nested body path", () => {
    const result = captureVariables(
      { id: "body.data.id" },
      makeResponse(),
      {}
    );
    expect(result.id).toBe(42);
  });

  it("captures from response header", () => {
    const result = captureVariables(
      { ct: "header.content-type" },
      makeResponse(),
      {}
    );
    expect(result.ct).toBe("application/json");
  });

  it("throws when capture path does not resolve", () => {
    expect(() =>
      captureVariables({ token: "body.missing" }, makeResponse(), {})
    ).toThrow("did not resolve");
  });

  it("throws on invalid capture path prefix", () => {
    expect(() =>
      captureVariables({ x: "other.path" }, makeResponse(), {})
    ).toThrow("Must start with 'body.', 'jwt.', or 'header.'");
  });

  it("preserves existing context", () => {
    const result = captureVariables(
      { id: "body.data.id" },
      makeResponse(),
      { existing: "value" }
    );
    expect(result.existing).toBe("value");
    expect(result.id).toBe(42);
  });
});
