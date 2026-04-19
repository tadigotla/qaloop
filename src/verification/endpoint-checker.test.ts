import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { checkEndpoint } from "./endpoint-checker.js";

const tmpDir = resolve("/tmp", "qa-endpoint-test");
const routeFile = resolve(tmpDir, "index.ts");

beforeAll(() => {
  mkdirSync(tmpDir, { recursive: true });
  writeFileSync(
    routeFile,
    `
  app.post('/api/v1/tickets', { preHandler: [app.authenticate] }, async (req, reply) => {})
  app.get('/api/v1/tickets/:id', { preHandler: [app.authenticate] }, async (req, reply) => {})
  app.post('/api/v1/communities/:communityId/parcels', { preHandler: [app.authenticate] }, async (req, reply) => {})
  app.delete('/api/v1/parcels/:id', { preHandler: [app.authenticate] }, async (req, reply) => {})
  `
  );
});

afterAll(() => rmSync(tmpDir, { recursive: true, force: true }));

describe("checkEndpoint", () => {
  it("finds exact match", () => {
    const result = checkEndpoint("POST", "/api/v1/tickets", [routeFile]);
    expect(result.passed).toBe(true);
  });

  it("finds parameterized match", () => {
    const result = checkEndpoint("GET", "/api/v1/tickets/{{ticket_id}}", [routeFile]);
    expect(result.passed).toBe(true);
  });

  it("matches multi-param paths", () => {
    const result = checkEndpoint("POST", "/api/v1/communities/{{community_id}}/parcels", [routeFile]);
    expect(result.passed).toBe(true);
  });

  it("fails for missing endpoint", () => {
    const result = checkEndpoint("POST", "/api/v1/auth/register", [routeFile]);
    expect(result.passed).toBe(false);
    expect(result.message).toContain("not found");
  });

  it("fails for wrong method", () => {
    const result = checkEndpoint("PUT", "/api/v1/tickets", [routeFile]);
    expect(result.passed).toBe(false);
  });

  it("handles query params in scenario path", () => {
    const result = checkEndpoint("GET", "/api/v1/tickets/{{id}}?page=1&limit=10", [routeFile]);
    expect(result.passed).toBe(true);
  });
});
