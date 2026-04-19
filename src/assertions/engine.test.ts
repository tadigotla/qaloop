import { describe, it, expect } from "vitest";
import { evaluateAssertion } from "./engine.js";
import type { HttpResponse } from "../http/client.js";

function makeResponse(overrides: Partial<HttpResponse> = {}): HttpResponse {
  return {
    status: 200,
    headers: { "content-type": "application/json; charset=utf-8" },
    body: { data: { id: 1, status: "NEW", items: [1, 2, 3] } },
    ...overrides,
  };
}

describe("status assertions", () => {
  it("passes when status matches", () => {
    const result = evaluateAssertion(
      { check: "status", expected: 200 },
      makeResponse()
    );
    expect(result.passed).toBe(true);
  });

  it("fails when status does not match", () => {
    const result = evaluateAssertion(
      { check: "status", expected: 200 },
      makeResponse({ status: 401 })
    );
    expect(result.passed).toBe(false);
    expect(result.actual).toBe(401);
    expect(result.expected).toBe(200);
  });
});

describe("body assertions", () => {
  it("equals — passes on match", () => {
    const result = evaluateAssertion(
      { check: "body", path: "data.status", equals: "NEW" },
      makeResponse()
    );
    expect(result.passed).toBe(true);
  });

  it("equals — fails on mismatch", () => {
    const result = evaluateAssertion(
      { check: "body", path: "data.status", equals: "CLOSED" },
      makeResponse()
    );
    expect(result.passed).toBe(false);
  });

  it("exists true — passes when path exists", () => {
    const result = evaluateAssertion(
      { check: "body", path: "data.id", exists: true },
      makeResponse()
    );
    expect(result.passed).toBe(true);
  });

  it("exists true — fails when path missing", () => {
    const result = evaluateAssertion(
      { check: "body", path: "data.email", exists: true },
      makeResponse()
    );
    expect(result.passed).toBe(false);
  });

  it("exists false — passes when path missing", () => {
    const result = evaluateAssertion(
      { check: "body", path: "data.email", exists: false },
      makeResponse()
    );
    expect(result.passed).toBe(true);
  });

  it("contains — passes on substring match", () => {
    const result = evaluateAssertion(
      { check: "body", path: "data.status", contains: "NE" },
      makeResponse()
    );
    expect(result.passed).toBe(true);
  });

  it("count — passes when array length matches", () => {
    const result = evaluateAssertion(
      { check: "body", path: "data.items", count: 3 },
      makeResponse()
    );
    expect(result.passed).toBe(true);
  });

  it("count — fails when array length differs", () => {
    const result = evaluateAssertion(
      { check: "body", path: "data.items", count: 5 },
      makeResponse()
    );
    expect(result.passed).toBe(false);
    expect(result.actual).toBe(3);
  });

  it("matches — passes on regex match", () => {
    const resp = makeResponse({ body: { id: "usr_abc123" } });
    const result = evaluateAssertion(
      { check: "body", path: "id", matches: "^usr_[a-z0-9]+$" },
      resp
    );
    expect(result.passed).toBe(true);
  });

  it("contains — passes on HTML string body with empty path", () => {
    const resp = makeResponse({
      body: '<html><body><div id="wizard">Create new visit</div></body></html>',
    });
    const result = evaluateAssertion(
      { check: "body", path: "", contains: "new visit" },
      resp
    );
    expect(result.passed).toBe(true);
  });

  it("contains — fails on HTML string body when text not present", () => {
    const resp = makeResponse({
      body: "<html><body><h1>Dashboard</h1></body></html>",
    });
    const result = evaluateAssertion(
      { check: "body", path: "", contains: "nonexistent" },
      resp
    );
    expect(result.passed).toBe(false);
  });

  it("matches — passes on HTML string body with empty path", () => {
    const resp = makeResponse({
      body: '<html><body><div class="ticket-row">Ticket 1</div></body></html>',
    });
    const result = evaluateAssertion(
      { check: "body", path: "", matches: 'class="ticket-row"' },
      resp
    );
    expect(result.passed).toBe(true);
  });

  it("empty path on object body returns the object", () => {
    const resp = makeResponse({ body: { id: 1, name: "test" } });
    const result = evaluateAssertion(
      { check: "body", path: "", exists: true },
      resp
    );
    expect(result.passed).toBe(true);
  });

  it("nested array index access", () => {
    const resp = makeResponse({
      body: { data: { items: [{ id: 1 }, { id: 2 }] } },
    });
    const result = evaluateAssertion(
      { check: "body", path: "data.items.0.id", equals: 1 },
      resp
    );
    expect(result.passed).toBe(true);
  });
});

describe("header assertions", () => {
  it("contains — passes on substring", () => {
    const result = evaluateAssertion(
      { check: "header", name: "content-type", contains: "application/json" },
      makeResponse()
    );
    expect(result.passed).toBe(true);
  });

  it("equals — passes on exact match", () => {
    const result = evaluateAssertion(
      {
        check: "header",
        name: "content-type",
        equals: "application/json; charset=utf-8",
      },
      makeResponse()
    );
    expect(result.passed).toBe(true);
  });

  it("fails when header missing", () => {
    const result = evaluateAssertion(
      { check: "header", name: "x-custom", contains: "foo" },
      makeResponse()
    );
    expect(result.passed).toBe(false);
    expect(result.actual).toBe("header not found");
  });

  it("case-insensitive header lookup", () => {
    const result = evaluateAssertion(
      { check: "header", name: "Content-Type", contains: "json" },
      makeResponse()
    );
    expect(result.passed).toBe(true);
  });
});
