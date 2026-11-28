import { z } from "zod";
import type { LineBucket } from "../payloadcms-config-backend/collections/cases.ts";
import type { CaseOverview, Person, TimelineEntry } from "../custom-ts-backend/endpoints/platform.ts";

export const person = z.object({
  id: z.string(),
  name: z.string(),
  initials: z.string(),
  role: z.string(),
}) satisfies z.ZodType<Person>;

export const timelineEntry = z.object({
  id: z.string(),
  at: z.string(),
  kind: z.enum(["auto", "human", "alert"]),
  text: z.string(),
  actor: z.string(),
  rule: z.string(),
  entity: z.string(),
}) satisfies z.ZodType<TimelineEntry>;

export const lineBucket = z.enum(["ready", "waiting", "blocked", "noOffer", "closed"]) satisfies z.ZodType<LineBucket>;

export const caseOverview = z.object({
  id: z.string(),
  caseId: z.string(),
  customer: z.object({
    id: z.string(),
    name: z.string(),
    contactRule: z.string(),
    contactRuleLabel: z.string(),
    strict: z.boolean(),
  }),
  vessel: z.string(),
  port: z.string(),
  eta: z.string().optional(),
  deadline: z.string().optional(),
  deadlineText: z.string(),
  stage: z.string(),
  steps: z.array(z.object({ label: z.string(), detail: z.string(), phase: z.number() })),
  current: z.number(),
  halted: z.enum(["", "lost", "paused"]),
  lines: z.object({
    total: z.number(),
    ready: z.number(),
    waiting: z.number(),
    blocked: z.number(),
    noOffer: z.number(),
    closed: z.number(),
    rows: z.array(
      z.object({
        lineNo: z.number(),
        description: z.string(),
        status: z.string(),
        bucket: lineBucket,
        confidence: z.number().optional(),
      }),
    ),
  }),
  fulfilment: z.object({
    started: z.boolean(),
    total: z.number(),
    ordered: z.number(),
    received: z.number(),
    delivered: z.number(),
    invoiced: z.number(),
    notes: z.array(z.string()),
  }),
  next: z.string(),
  blocker: z.string(),
  owner: person.nullable(),
  backup: person.nullable(),
  clarifications: z.array(
    z.object({
      lineNo: z.number().optional(),
      to: z.string(),
      via: z.string(),
      question: z.string(),
      askedAt: z.string().optional(),
      askedBy: z.string(),
      answer: z.string(),
      answeredAt: z.string().optional(),
      open: z.boolean(),
    }),
  ),
  tasks: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      type: z.string(),
      channel: z.string(),
      due: z.string().optional(),
      owner: z.string(),
      rule: z.string(),
      stop: z.string(),
    }),
  ),
  timeline: z.array(timelineEntry),
  canReassign: z.boolean(),
  team: z.array(person),
}) satisfies z.ZodType<CaseOverview>;
