import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createServer, type Server } from "node:http";
import { writeFileSync, mkdirSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { stringify as yamlStringify } from "yaml";
import { loadSetupFile, executeSharedSetup } from "./setup.js";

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
        res.end(JSON.stringify({ accessToken: "test-token", userId: "u1" }));
        return;
      }

      if (req.url === "/api/communities" && req.method === "GET") {
        res.writeHead(200);
        res.end(JSON.stringify([{ id: "comm-1", name: "Test" }]));
        return;
      }

      if (req.url === "/api/fail") {
        res.writeHead(401);
        res.end(JSON.stringify({ error: "unauthorized" }));
        return;
      }

      res.writeHead(404);
      res.end(JSON.stringify({ error: "not found" }));
    });
  });

  await new Promise<void>((r) => {
    server.listen(0, () => {
      port = (server.address() as any).port;
      r();
    });
  });
});

afterAll(() => server.close());

describe("loadSetupFile", () => {
  const tmpDir = resolve("/tmp", "qa-setup-test");

  beforeAll(() => mkdirSync(tmpDir, { recursive: true }));
  afterAll(() => rmSync(tmpDir, { recursive: true, force: true }));

  it("returns null when file does not exist", () => {
    expect(loadSetupFile("/tmp/nonexistent-qa-dir")).toBeNull();
  });

  it("loads a valid setup file", () => {
    writeFileSync(
      resolve(tmpDir, "setup.yaml"),
      yamlStringify({
        steps: [
          { name: "Login", method: "POST", path: "/api/login", capture: { token: "body.token" } },
        ],
      })
    );
    const steps = loadSetupFile(tmpDir);
    expect(steps).toHaveLength(1);
    expect(steps![0].name).toBe("Login");
  });

  it("throws on invalid setup file", () => {
    writeFileSync(resolve(tmpDir, "setup.yaml"), yamlStringify({ steps: [] }));
    expect(() => loadSetupFile(tmpDir)).toThrow();
  });
});

describe("executeSharedSetup", () => {
  it("executes steps and returns captured variables", async () => {
    const steps = [
      {
        name: "Login",
        method: "POST",
        path: "/api/auth/login",
        body: { email: "test@test.com" },
        capture: { token: "body.accessToken", user_id: "body.userId" },
      },
    ];
    const ctx = await executeSharedSetup(steps, `http://localhost:${port}`);
    expect(ctx.token).toBe("test-token");
    expect(ctx.user_id).toBe("u1");
  });

  it("chains variables across steps", async () => {
    const steps = [
      {
        name: "Login",
        method: "POST",
        path: "/api/auth/login",
        body: { email: "test@test.com" },
        capture: { token: "body.accessToken" },
      },
      {
        name: "Get communities",
        method: "GET",
        path: "/api/communities",
        headers: { Authorization: "Bearer {{token}}" },
        capture: { community_id: "body.0.id" },
      },
    ];
    const ctx = await executeSharedSetup(steps, `http://localhost:${port}`);
    expect(ctx.token).toBe("test-token");
    expect(ctx.community_id).toBe("comm-1");
  });

  it("throws on step failure (non-2xx)", async () => {
    const steps = [
      { name: "Fail step", method: "POST", path: "/api/fail" },
    ];
    await expect(
      executeSharedSetup(steps, `http://localhost:${port}`)
    ).rejects.toThrow('step 1 ("Fail step") returned status 401');
  });

  it("throws on capture failure", async () => {
    const steps = [
      {
        name: "Login",
        method: "POST",
        path: "/api/auth/login",
        capture: { missing: "body.nonexistent.path" },
      },
    ];
    await expect(
      executeSharedSetup(steps, `http://localhost:${port}`)
    ).rejects.toThrow('step 1 ("Login") capture failed');
  });
});
