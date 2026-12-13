import { z } from 'zod';

const caseStatusSchema = z.enum(['open', 'resolved']);
const caseTargetTypeSchema = z.enum(['post', 'reply', 'room', 'member', 'recommendation']);
const caseResolutionSchema = z.enum(['ignored', 'removed', 'suspended']);
const reasonSchema = z.enum(['spam', 'offensive', 'misinformation', 'inappropriate', 'other']);

export const caseListQuerySchema = z.object({
  status: caseStatusSchema.optional(),
  targetType: caseTargetTypeSchema.optional(),
  overdue: z
    .enum(['true', 'false'])
    .optional()
    .transform((value) => value === 'true'),
  cursor: z.string().min(1).max(512).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export interface CaseListQuery {
  status?: z.output<typeof caseStatusSchema> | undefined;
  targetType?: z.output<typeof caseTargetTypeSchema> | undefined;
  overdue: boolean;
  cursor?: string | undefined;
  limit: number;
}

export const caseListItemSchema = z.strictObject({
  id: z.string(),
  targetType: caseTargetTypeSchema,
  status: caseStatusSchema,
  resolution: caseResolutionSchema.nullable(),
  reportCount: z.number(),
  topReason: reasonSchema,
  openedAt: z.string(),
  dueAt: z.string(),
  version: z.number(),
});

export type CaseListItem = z.output<typeof caseListItemSchema>;

export const caseListSchema = z.strictObject({
  items: z.array(caseListItemSchema),
  nextCursor: z.string().nullable(),
});

export type CaseList = z.output<typeof caseListSchema>;

export const caseIdParamSchema = z.string().min(1).max(64);

const caseActionSchema = z.enum(['ignore', 'remove', 'suspend']);

export const caseDetailSchema = caseListItemSchema.extend({
  reasons: z.strictObject({
    spam: z.number(),
    offensive: z.number(),
    misinformation: z.number(),
    inappropriate: z.number(),
    other: z.number(),
  }),
  target: z.strictObject({
    available: z.boolean(),
    excerpt: z.string().nullable(),
    createdAt: z.string().nullable(),
    author: z.strictObject({ id: z.string(), name: z.string() }).nullable(),
    context: z.string().nullable(),
  }),
  authorHistory: z.strictObject({
    previousCases: z.number(),
    activeSanction: z
      .strictObject({ kind: z.enum(['suspension', 'ban']), endsAt: z.string().nullable() })
      .nullable(),
  }),
  decisions: z.array(
    z.strictObject({
      id: z.string(),
      action: z.string(),
      reason: z.string(),
      actor: z.strictObject({ id: z.string(), name: z.string() }),
      decidedAt: z.string(),
    }),
  ),
  allowedActions: z.array(caseActionSchema),
  undo: z.strictObject({ decisionId: z.string(), until: z.string() }).nullable(),
});

export type CaseDetail = z.output<typeof caseDetailSchema>;

const reasonTextSchema = z.string().trim().min(8).max(500);
const versionSchema = z.number().int().min(1);

export const caseDecisionBodySchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('ignore'), reason: reasonTextSchema, version: versionSchema }),
  z.object({ action: z.literal('remove'), reason: reasonTextSchema, version: versionSchema }),
  z.object({
    action: z.literal('suspend'),
    reason: reasonTextSchema,
    removeContent: z.boolean(),
    version: versionSchema,
  }),
]);

export type CaseDecisionBody = z.output<typeof caseDecisionBodySchema>;

export const caseUndoBodySchema = z.object({
  decisionId: z.string().min(1).max(64),
  version: versionSchema,
});

export type CaseUndoBody = z.output<typeof caseUndoBodySchema>;
