import { describe, it, expect } from "vitest";
import {
  parseZodSchemas,
  checkBodyAgainstSchema,
  extractBodyFields,
} from "./schema-matcher.js";

const sampleSchema = `
import { z } from 'zod'

export const createTicketSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  category: z.string().optional(),
  priority: z.string().optional(),
}).strict()

export const uploadUrlSchema = z.object({
  entityType: z.string().min(1),
  entityId: z.string().min(1),
  fileName: z.string().min(1),
  mimeType: z.string().min(1),
  fileSizeBytes: z.number().int().positive(),
}).strict()

export const updateSchema = z.object({
  name: z.string().min(1).optional(),
  isActive: z.boolean().optional(),
}).strip()
`;

describe("parseZodSchemas", () => {
  it("parses multiple schemas", () => {
    const schemas = parseZodSchemas(sampleSchema);
    expect(schemas).toHaveLength(3);
    expect(schemas[0].name).toBe("createTicketSchema");
    expect(schemas[1].name).toBe("uploadUrlSchema");
    expect(schemas[2].name).toBe("updateSchema");
  });

  it("identifies required vs optional fields", () => {
    const schemas = parseZodSchemas(sampleSchema);
    const ticket = schemas[0];
    expect(ticket.fields.find((f) => f.name === "title")?.required).toBe(true);
    expect(ticket.fields.find((f) => f.name === "category")?.required).toBe(false);
  });

  it("identifies strict vs strip", () => {
    const schemas = parseZodSchemas(sampleSchema);
    expect(schemas[0].strict).toBe(true);
    expect(schemas[2].strict).toBe(false);
  });
});

describe("checkBodyAgainstSchema", () => {
  const schema = parseZodSchemas(sampleSchema)[0]; // createTicketSchema

  it("passes when fields match", () => {
    const result = checkBodyAgainstSchema(["title", "description"], schema);
    expect(result.passed).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it("fails on extra field with strict schema", () => {
    const result = checkBodyAgainstSchema(
      ["title", "description", "role"],
      schema
    );
    expect(result.passed).toBe(false);
    expect(result.errors[0]).toContain("'role' not in");
  });

  it("fails on missing required field", () => {
    const result = checkBodyAgainstSchema(["title"], schema);
    expect(result.passed).toBe(false);
    expect(result.errors[0]).toContain("Missing required field 'description'");
  });

  it("detects casing mismatch", () => {
    const upload = parseZodSchemas(sampleSchema)[1]; // uploadUrlSchema
    const result = checkBodyAgainstSchema(
      ["entity_type", "entityId", "fileName", "mimeType", "fileSizeBytes"],
      upload
    );
    expect(result.passed).toBe(false);
    expect(result.errors.some((e) => e.includes("casing"))).toBe(true);
  });

  it("warns on extra field with strip schema", () => {
    const strip = parseZodSchemas(sampleSchema)[2]; // updateSchema
    const result = checkBodyAgainstSchema(["name", "extra"], strip);
    expect(result.passed).toBe(true); // strip doesn't fail, just warns
    expect(result.warnings[0]).toContain("will be stripped");
  });
});

describe("extractBodyFields", () => {
  it("extracts top-level keys", () => {
    expect(extractBodyFields({ a: 1, b: "x" })).toEqual(["a", "b"]);
  });

  it("returns empty for non-object", () => {
    expect(extractBodyFields("string")).toEqual([]);
    expect(extractBodyFields(null)).toEqual([]);
  });
});
