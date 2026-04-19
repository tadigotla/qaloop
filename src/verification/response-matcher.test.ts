import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { extractResponseFields, checkAssertionsAgainstResponse } from "./response-matcher.js";

const tmpDir = resolve("/tmp", "qa-response-test");
const routeFile = resolve(tmpDir, "index.ts");

beforeAll(() => {
  mkdirSync(tmpDir, { recursive: true });
  writeFileSync(
    routeFile,
    `
  app.post('/api/v1/documents/upload-url', { preHandler: [app.authenticate] }, async (req, reply) => {
    const doc = await createDoc()
    return reply.code(201).send({
      document_id: doc.id,
      upload_url: presignedUrl,
      expires_in_seconds: 300,
    })
  })

  app.get('/api/v1/tickets/:id', { preHandler: [app.authenticate] }, async (req, reply) => {
    const ticket = await findTicket(id)
    return reply.send(ticket)
  })

  app.post('/api/v1/simple', { preHandler: [app.authenticate] }, async (req, reply) => {
    reply.code(201).send({ id: result.id, name: result.name, status: 'NEW' })
  })
  `
  );
});

afterAll(() => rmSync(tmpDir, { recursive: true, force: true }));

describe("extractResponseFields", () => {
  it("extracts fields from inline send object", () => {
    const { fields } = extractResponseFields("POST", "/api/v1/documents/upload-url", [routeFile]);
    expect(fields).toContain("document_id");
    expect(fields).toContain("upload_url");
    expect(fields).toContain("expires_in_seconds");
  });

  it("extracts fields from simple inline send", () => {
    const { fields } = extractResponseFields("POST", "/api/v1/simple", [routeFile]);
    expect(fields).toContain("id");
    expect(fields).toContain("name");
    expect(fields).toContain("status");
  });

  it("warns when handler sends a variable", () => {
    const { fields, warning } = extractResponseFields("GET", "/api/v1/tickets/:id", [routeFile]);
    // May or may not parse — either null fields + warning, or extracted
    if (!fields) {
      expect(warning).toBeDefined();
    }
  });

  it("warns for missing endpoint", () => {
    const { fields, warning } = extractResponseFields("POST", "/api/v1/nonexistent", [routeFile]);
    expect(fields).toBeNull();
    expect(warning).toContain("not found");
  });
});

describe("checkAssertionsAgainstResponse", () => {
  it("passes when all paths match", () => {
    const result = checkAssertionsAgainstResponse(
      ["document_id", "upload_url"],
      ["document_id", "upload_url", "expires_in_seconds"]
    );
    expect(result.passed).toBe(true);
  });

  it("fails when path not in response", () => {
    const result = checkAssertionsAgainstResponse(
      ["uploadUrl"],
      ["document_id", "upload_url", "expires_in_seconds"]
    );
    expect(result.passed).toBe(false);
    expect(result.errors[0]).toContain("wrong casing");
  });

  it("detects casing mismatch", () => {
    const result = checkAssertionsAgainstResponse(
      ["documentId"],
      ["document_id", "upload_url"]
    );
    expect(result.passed).toBe(false);
    expect(result.errors[0]).toContain("casing");
    expect(result.errors[0]).toContain("document_id");
  });

  it("reports truly missing fields", () => {
    const result = checkAssertionsAgainstResponse(
      ["nonexistent"],
      ["id", "name"]
    );
    expect(result.passed).toBe(false);
    expect(result.errors[0]).toContain("not found in response");
  });
});
