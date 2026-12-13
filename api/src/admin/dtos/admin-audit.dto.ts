import { z } from 'zod';

const filterText = z.string().trim().min(1).max(128);
const instant = z.iso.datetime().transform((iso) => new Date(iso));

export const auditListQuerySchema = z.object({
  actorId: filterText.optional(),
  action: filterText.optional(),
  targetType: filterText.optional(),
  targetId: filterText.optional(),
  from: instant.optional(),
  to: instant.optional(),
  cursor: z.string().min(1).max(512).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export interface AuditListQuery {
  actorId?: string | undefined;
  action?: string | undefined;
  targetType?: string | undefined;
  targetId?: string | undefined;
  from?: Date | undefined;
  to?: Date | undefined;
  cursor?: string | undefined;
  limit: number;
}

const snapshotSchema = z.record(z.string(), z.json()).nullable();

export const auditEventViewSchema = z.strictObject({
  id: z.string(),
  at: z.string(),
  action: z.string(),
  actor: z
    .strictObject({
      id: z.string(),
      name: z.string().nullable(),
      role: z.enum(['founder', 'reviewer']).nullable(),
    })
    .nullable(),
  target: z.strictObject({ type: z.string(), id: z.string(), label: z.string().nullable() }),
  reason: z.string().nullable(),
  before: snapshotSchema,
  after: snapshotSchema,
});

export type AuditEventView = z.output<typeof auditEventViewSchema>;

export const auditListSchema = z.strictObject({
  items: z.array(auditEventViewSchema),
  nextCursor: z.string().nullable(),
});

export type AuditList = z.output<typeof auditListSchema>;
