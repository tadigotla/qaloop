import { z } from "zod";

export const preconditionSchema = z.object({
  method: z.string().min(1),
  path: z.string().min(1),
  headers: z.record(z.string()).optional(),
  body: z.unknown().optional(),
  capture: z.record(z.string()).optional(),
});

export const actionSchema = z.object({
  method: z.string().min(1),
  path: z.string().min(1),
  headers: z.record(z.string()).optional(),
  body: z.unknown().optional(),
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

export const scenarioSchema = z.object({
  scenario_id: z.string().min(1),
  spec_ref: z.string().min(1),
  spec_requirement: z.string().min(1),
  status: z.enum(["proposed", "approved", "rejected"]),
  designer_notes: z.string().optional(),
  preconditions: z.array(preconditionSchema).optional(),
  action: actionSchema,
  assertions: z.array(assertionSchema).min(1),
  cleanup: z.array(cleanupStepSchema).optional(),
});

export type ScenarioFile = z.infer<typeof scenarioSchema>;
export type Precondition = z.infer<typeof preconditionSchema>;
export type Action = z.infer<typeof actionSchema>;
export type AssertionSpec = z.infer<typeof assertionSchema>;
