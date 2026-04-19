import { z } from "zod";

export const preconditionSchema = z.object({
  method: z.string().min(1),
  path: z.string().min(1),
  headers: z.record(z.string()).optional(),
  body: z.unknown().optional(),
  capture: z.record(z.string()).optional(),
  content_type: z.enum(["json", "form"]).optional(),
});

export const actionSchema = z.object({
  method: z.string().min(1),
  path: z.string().min(1),
  headers: z.record(z.string()).optional(),
  body: z.unknown().optional(),
  content_type: z.enum(["json", "form"]).optional(),
  follow_redirects: z.boolean().optional(),
});

export const assertionSchema = z.object({
  check: z.enum(["status", "body", "header"]),
  expected: z.number().optional(),
  path: z.string().optional(),
  equals: z.unknown().optional(),
  exists: z.boolean().optional(),
  contains: z.string().optional(),
  count: z.number().optional(),
  matches: z.string().optional(),
  name: z.string().optional(),
});

export const cleanupStepSchema = z.object({
  method: z.string().min(1),
  path: z.string().min(1),
  headers: z.record(z.string()).optional(),
  body: z.unknown().optional(),
});

// --- Web scenario schemas ---

export const webAssertionSchema = z.object({
  selector: z.string().optional(),
  exists: z.boolean().optional(),
  text_contains: z.string().optional(),
  count: z.number().optional(),
  attribute: z.string().optional(),
  equals: z.unknown().optional(),
  url: z.string().optional(),
  url_contains: z.string().optional(),
});

export const webStepSchema = z.union([
  z.object({ goto: z.string() }),
  z.object({ click: z.string() }),
  z.object({ type: z.object({ selector: z.string(), text: z.string() }) }),
  z.object({ fill: z.object({ selector: z.string(), value: z.string() }) }),
  z.object({ submit: z.string() }),
  z.object({ waitFor: z.string() }),
  z.object({ wait: z.number() }),
  z.object({ assert: webAssertionSchema }),
]);

export const webActionSchema = z.object({
  steps: z.array(webStepSchema).min(1),
});

export const scenarioSchema = z.object({
  scenario_id: z.string().min(1),
  spec_ref: z.string().min(1),
  spec_requirement: z.string().min(1),
  status: z.enum(["proposed", "approved", "rejected"]),
  kind: z.enum(["api", "web"]).default("api"),
  designer_notes: z.string().optional(),
  preconditions: z.array(preconditionSchema).optional(),
  action: z.union([actionSchema, webActionSchema]),
  assertions: z.array(assertionSchema).optional(),
  cleanup: z.array(cleanupStepSchema).optional(),
});

export type ScenarioFile = z.infer<typeof scenarioSchema>;
export type Precondition = z.infer<typeof preconditionSchema>;
export type Action = z.infer<typeof actionSchema>;
export type WebAction = z.infer<typeof webActionSchema>;
export type WebStep = z.infer<typeof webStepSchema>;
export type WebAssertion = z.infer<typeof webAssertionSchema>;
export type AssertionSpec = z.infer<typeof assertionSchema>;
