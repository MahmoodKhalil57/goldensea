import { z } from "zod";
import type { IntegrationsView } from "../payloadcms-config/endpoints/platform.ts";
import type { IntegrationsGlobal, MigrationPart } from "../transformers/views/integrations.ts";

const message = z.object({ subject: z.string(), body: z.string() });

export const integrationsView = z.object({
  ack: z.object({
    en: message,
    ar: message,
    version: z.number(),
    status: z.string(),
    approvedBy: z.string(),
    to: z.string(),
    from: z.string(),
  }),
  language: z.object({ default: z.string(), documents: z.array(z.string()) }),
  myLanguage: z.string(),
  canSettings: z.boolean(),
}) satisfies z.ZodType<IntegrationsView>;

const optionalNumber = z
  .number()
  .nullish()
  .transform((v) => v ?? undefined);
const optionalString = z
  .string()
  .nullish()
  .transform((v) => v ?? undefined);

export const migrationPart = z.object({
  part: optionalString,
  inOdoo: optionalNumber,
  moved: optionalNumber,
  checked: optionalNumber,
  status: optionalString,
}) satisfies z.ZodType<MigrationPart>;

export const integrationsGlobal = z.object({
  emailImport: z.record(z.string(), z.unknown()).optional(),
  migration: z.array(migrationPart).optional(),
  backups: z.record(z.string(), z.unknown()).optional(),
}) satisfies z.ZodType<IntegrationsGlobal>;
