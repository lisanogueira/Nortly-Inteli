import { z } from 'zod';
import type { CaseReason } from '../interfaces/case.interface';

export const caseReasons = [
  'spam',
  'offensive',
  'misinformation',
  'inappropriate',
  'other',
] as const satisfies readonly CaseReason[];

const targetTypeSchema = z.enum(['post', 'reply', 'room', 'member', 'recommendation']);

const listItemDtoSchema = z.object({
  id: z.string(),
  targetType: targetTypeSchema,
  status: z.enum(['open', 'resolved']),
  resolution: z.enum(['ignored', 'removed', 'suspended']).nullable(),
  reportCount: z.number(),
  topReason: z.string(),
  openedAt: z.string(),
  dueAt: z.string(),
  version: z.number(),
});

export const caseListPageDtoSchema = z.object({
  items: z.array(listItemDtoSchema),
  nextCursor: z.string().nullable(),
});

export const caseDetailDtoSchema = listItemDtoSchema.extend({
  reasons: z.object({
    spam: z.number(),
    offensive: z.number(),
    misinformation: z.number(),
    inappropriate: z.number(),
    other: z.number(),
  }),
  target: z.object({
    available: z.boolean(),
    excerpt: z.string().nullable(),
    createdAt: z.string().nullable(),
    author: z.object({ id: z.string(), name: z.string() }).nullable(),
    context: z.string().nullable(),
  }),
  authorHistory: z.object({
    previousCases: z.number(),
    activeSanction: z
      .object({ kind: z.enum(['suspension', 'ban']), endsAt: z.string().nullable() })
      .nullable(),
  }),
  decisions: z.array(
    z.object({
      id: z.string(),
      action: z.string(),
      reason: z.string(),
      actor: z.object({ id: z.string(), name: z.string() }),
      decidedAt: z.string(),
    }),
  ),
  allowedActions: z.array(z.enum(['ignore', 'remove', 'suspend'])),
  undo: z.object({ decisionId: z.string(), until: z.string() }).nullable(),
});

export type CaseListItemDto = z.infer<typeof listItemDtoSchema>;
export type CaseDetailDto = z.infer<typeof caseDetailDtoSchema>;

export const caseDecisionFormSchema = z.object({
  action: z.enum(['ignore', 'remove', 'suspend']),
  reason: z.string().trim().min(8).max(500),
  removeContent: z.boolean(),
});

export type CaseDecisionForm = z.infer<typeof caseDecisionFormSchema>;
