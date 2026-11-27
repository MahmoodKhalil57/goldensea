import { z } from "zod";
import type { AcceptanceTest, Plan, ProjectView } from "../payloadcms-config/endpoints/platform.ts";

export const workPackage = z.object({
  name: z.string(),
  detail: z.string(),
  href: z.string(),
}) satisfies z.ZodType<Plan["platform"][number]>;

export const phase = z.object({
  key: z.string(),
  name: z.string(),
  weeks: z.string(),
  from: z.number(),
  to: z.number(),
  goal: z.string(),
  packages: z.array(workPackage),
}) satisfies z.ZodType<Plan["phases"][number]>;

export const plan = z.object({
  phases: z.array(phase),
  platform: z.array(workPackage),
  milestones: z.array(z.object({ week: z.string(), title: z.string(), text: z.string() })),
  problems: z.array(z.tuple([z.string(), z.string(), z.string()])),
  requirements: z.array(z.tuple([z.string(), z.number(), z.string()])),
  trust: z.array(z.tuple([z.string(), z.string(), z.string()])),
  monthly: z.array(z.tuple([z.string(), z.string()])),
  payment: z.array(z.tuple([z.string(), z.string()])),
}) satisfies z.ZodType<Plan>;

export const acceptanceTest = z.object({
  no: z.number(),
  scenario: z.string(),
  evidence: z.string(),
  href: z.string(),
  pass: z.boolean(),
  status: z.string(),
  check: z.string(),
}) satisfies z.ZodType<AcceptanceTest>;

export const projectView = plan.extend({
  acceptance: z.array(acceptanceTest),
  checkedAt: z.string(),
}) satisfies z.ZodType<ProjectView>;
