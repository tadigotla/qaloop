import { describe, it, expect, vi, beforeAll, afterAll } from "vitest";
import { createServer, type Server } from "node:http";
import { writeFileSync, mkdirSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { stringify as yamlStringify } from "yaml";
import { loadScenario, executeScenario } from "./executor.js";
import type { ScenarioFile } from "./schema.js";

let server: Server;
let port: number;

beforeAll(async () => {
  server = createServer((req, res) => {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      res.setHeader("Content-Type", "application/json");

      if (req.url === "/api/auth/login" && req.method === "POST") {
        res.writeHead(200);
        res.end(JSON.stringify({ accessToken: "test-jwt-token" }));
        return;
      }

      if (req.url === "/api/tickets" && req.method === "POST") {
        res.writeHead(201);
        res.end(JSON.stringify({ data: { id: "ticket-123", status: "NEW" } }));
        return;
      }

      if (req.url?.startsWith("/api/tickets/") && req.method === "GET") {
        res.writeHead(200);
        res.end(
          JSON.stringify({ data: { id: "ticket-123", status: "NEW" } })
        );
        return;
      }

      if (req.url === "/api/slow") {
        // intentionally don't respond to test timeout
        return;
      }

      if (req.url === "/api/form-test" && req.method === "POST") {
        // Echo back the content-type to verify form encoding
        res.writeHead(200);
        res.end(JSON.stringify({
          content_type: req.headers["content-type"],
          body_raw: body,
        }));
        return;
      }

      if (req.url === "/api/fail-setup") {
        res.writeHead(401);
        res.end(JSON.stringify({ error: "unauthorized" }));
        return;
      }

      if (req.url === "/api/rules" && req.method === "POST") {
        res.writeHead(201);
        res.end(JSON.stringify({ id: "rule-999", entityType: "ticket" }));
        return;
      }

      if (req.url === "/api/rules/rule-999" && req.method === "DELETE") {
        res.writeHead(204);
        res.end();
        return;
      }

      res.writeHead(404);
      res.end(JSON.stringify({ error: "not found" }));
    });
  });

  await new Promise<void>((resolve) => {
    server.listen(0, () => {
      port = (server.address() as any).port;
      resolve();
    });
  });
});

afterAll(() => {
  server.close();
});

function baseScenario(overrides: Partial<ScenarioFile> = {}): ScenarioFile {
  return {
    scenario_id: "test--basic",
    spec_ref: "openspec/specs/test/spec.md#basic",
    spec_requirement: "Test requirement",
    status: "approved",
    action: {
      method: "POST",
      path: "/api/tickets",
      body: { title: "Test" },
    },
    assertions: [{ check: "status", expected: 201 }],
    ...overrides,
  };
}

describe("executeScenario", () => {
  it("returns pass when all assertions pass", async () => {
    const result = await executeScenario(
      baseScenario(),
      `http://localhost:${port}`,
      5000
    );
    expect(result.status).toBe("pass");
    expect(result.assertions[0].passed).toBe(true);
  });

  it("returns fail when an assertion fails", async () => {
    const result = await executeScenario(
      baseScenario({
        assertions: [{ check: "status", expected: 200 }],
      }),
      `http://localhost:${port}`,
      5000
    );
    expect(result.status).toBe("fail");
    expect(result.assertions[0].passed).toBe(false);
    expect(result.assertions[0].actual).toBe(201);
  });

  it("returns blocked when precondition fails", async () => {
    const result = await executeScenario(
      baseScenario({
        preconditions: [
          { method: "POST", path: "/api/fail-setup" },
        ],
      }),
      `http://localhost:${port}`,
      5000
    );
    expect(result.status).toBe("blocked");
    expect(result.error).toContain("status 401");
  });

  it("returns error on timeout", async () => {
    const result = await executeScenario(
      baseScenario({
        action: { method: "GET", path: "/api/slow" },
      }),
      `http://localhost:${port}`,
      200 // 200ms timeout
    );
    expect(result.status).toBe("error");
    expect(result.error).toContain("timed out");
  });

  it("uses initialContext variables in action", async () => {
    const result = await executeScenario(
      baseScenario({
        preconditions: [],
        action: {
          method: "GET",
          path: "/api/tickets/test-jwt-token",
          headers: { Authorization: "Bearer {{token}}" },
        },
        assertions: [{ check: "status", expected: 200 }],
      }),
      `http://localhost:${port}`,
      5000,
      { token: "test-jwt-token" }
    );
    expect(result.status).toBe("pass");
  });

  it("sends form-encoded body when content_type is form", async () => {
    const result = await executeScenario(
      baseScenario({
        action: {
          method: "POST",
          path: "/api/form-test",
          content_type: "form",
          body: { mark: "FLAG", note: "test note" },
        },
        assertions: [
          { check: "status", expected: 200 },
          { check: "body", path: "content_type", contains: "x-www-form-urlencoded" },
        ],
      }),
      `http://localhost:${port}`,
      5000
    );
    expect(result.status).toBe("pass");
  });

  it("scenario precondition overrides initialContext", async () => {
    const result = await executeScenario(
      baseScenario({
        preconditions: [
          {
            method: "POST",
            path: "/api/auth/login",
            body: { email: "a@b.com", password: "x" },
            capture: { token: "body.accessToken" },
          },
        ],
        action: {
          method: "GET",
          path: "/api/tickets/test-jwt-token",
          headers: { Authorization: "Bearer {{token}}" },
        },
        assertions: [{ check: "status", expected: 200 }],
      }),
      `http://localhost:${port}`,
      5000,
      { token: "old-value-should-be-overridden" }
    );
    expect(result.status).toBe("pass");
  });

  it("executes cleanup after result is recorded", async () => {
    const result = await executeScenario(
      baseScenario({
        action: {
          method: "POST",
          path: "/api/rules",
          body: { entityType: "ticket" },
        },
        assertions: [{ check: "status", expected: 201 }],
        cleanup: [
          {
            method: "DELETE",
            path: "/api/rules/{{_response.id}}",
          },
        ],
      }),
      `http://localhost:${port}`,
      5000
    );
    expect(result.status).toBe("pass");
  });

  it("cleanup failure does not change pass result", async () => {
    const result = await executeScenario(
      baseScenario({
        action: {
          method: "POST",
          path: "/api/rules",
          body: { entityType: "ticket" },
        },
        assertions: [{ check: "status", expected: 201 }],
        cleanup: [
          {
            method: "DELETE",
            path: "/api/nonexistent/{{_response.id}}",
          },
        ],
      }),
      `http://localhost:${port}`,
      5000
    );
    expect(result.status).toBe("pass");
  });

  it("scenario without cleanup works as before", async () => {
    const result = await executeScenario(
      baseScenario(),
      `http://localhost:${port}`,
      5000
    );
    expect(result.status).toBe("pass");
    // No cleanup field — should not error
  });

  it("chains precondition captures into action", async () => {
    const result = await executeScenario(
      baseScenario({
        preconditions: [
          {
            method: "POST",
            path: "/api/auth/login",
            body: { email: "a@b.com", password: "x" },
            capture: { token: "body.accessToken" },
          },
        ],
        action: {
          method: "GET",
          path: "/api/tickets/{{token}}",
          headers: { Authorization: "Bearer {{token}}" },
        },
        assertions: [{ check: "status", expected: 200 }],
      }),
      `http://localhost:${port}`,
      5000
    );
    expect(result.status).toBe("pass");
  });
});

describe("loadScenario", () => {
  const tmpDir = resolve("/tmp", "qa-agent-scenario-test");

  beforeAll(() => mkdirSync(tmpDir, { recursive: true }));
  afterAll(() => rmSync(tmpDir, { recursive: true, force: true }));

  it("loads a valid scenario YAML file", () => {
    const file = resolve(tmpDir, "test.yaml");
    writeFileSync(file, yamlStringify(baseScenario()));
    const scenario = loadScenario(file);
    expect(scenario.scenario_id).toBe("test--basic");
  });

  it("throws on invalid scenario file", () => {
    const file = resolve(tmpDir, "bad.yaml");
    writeFileSync(file, yamlStringify({ invalid: true }));
    expect(() => loadScenario(file)).toThrow("Invalid scenario file");
  });
});
