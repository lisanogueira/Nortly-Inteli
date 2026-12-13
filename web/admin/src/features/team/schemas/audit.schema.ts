import { z } from 'zod';
import type { AuditPage } from '../interfaces/audit.interface';

const recordSchema = z.record(z.string(), z.unknown());

export const auditPageSchema = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      at: z.string(),
      action: z.string(),
      actor: z
        .object({
          id: z.string(),
          name: z.string(),
          role: z.enum(['founder', 'reviewer']).nullable(),
        })
        .nullable(),
      target: z.object({ type: z.string(), id: z.string(), label: z.string().nullable() }),
      reason: z.string().nullable(),
      before: recordSchema.nullable(),
      after: recordSchema.nullable(),
    }),
  ),
  nextCursor: z.string().nullable(),
}) satisfies z.ZodType<AuditPage>;
