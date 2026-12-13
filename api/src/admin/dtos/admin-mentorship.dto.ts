import { z } from 'zod';

const mentorshipStatusSchema = z.enum(['pending', 'verified', 'refused']);

export const invalidQueryFailure = { code: 'invalid_query', message: 'Invalid query' };

export const mentorshipListQuerySchema = z.object({
  status: mentorshipStatusSchema.optional(),
  q: z
    .string()
    .trim()
    .max(100)
    .optional()
    .transform((value) => (value === '' ? undefined : value)),
  cursor: z.string().min(1).max(512).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export interface MentorshipListQuery {
  status?: z.output<typeof mentorshipStatusSchema> | undefined;
  q?: string | undefined;
  cursor?: string | undefined;
  limit: number;
}

export const mentorshipListItemSchema = z.strictObject({
  userId: z.string(),
  name: z.string(),
  email: z.string(),
  jobTitle: z.string(),
  status: mentorshipStatusSchema,
  submittedAt: z.string(),
  dueAt: z.string().nullable(),
  decidedAt: z.string().nullable(),
  version: z.number(),
});

export type MentorshipListItem = z.output<typeof mentorshipListItemSchema>;

export const mentorshipListSchema = z.strictObject({
  items: z.array(mentorshipListItemSchema),
  nextCursor: z.string().nullable(),
});

export type MentorshipList = z.output<typeof mentorshipListSchema>;

const checklistSchema = z.strictObject({
  linkedinMatches: z.boolean(),
  roleConfirmed: z.boolean(),
  motivationAdequate: z.boolean(),
});

export const mentorshipDetailSchema = mentorshipListItemSchema.extend({
  linkedinUrl: z.string(),
  reason: z.string(),
  applications: z.array(
    z.strictObject({
      id: z.string(),
      submittedAt: z.string(),
      status: z.string(),
      decidedAt: z.string().nullable(),
    }),
  ),
  decisions: z.array(
    z.strictObject({
      id: z.string(),
      decision: z.enum(['verified', 'refused', 'undo']),
      reason: z.string().nullable(),
      checklist: checklistSchema.nullable(),
      actor: z.strictObject({ id: z.string(), name: z.string().nullable() }),
      decidedAt: z.string(),
    }),
  ),
  undo: z.strictObject({ decisionId: z.string(), until: z.string() }).nullable(),
  retryAvailableAt: z.string().nullable(),
});

export type MentorshipDetail = z.output<typeof mentorshipDetailSchema>;

export const userIdParamSchema = z.string().min(1).max(64);

const decisionReasonSchema = z.string().trim().min(8).max(500);
const versionSchema = z.number().int().min(1);

export const mentorshipDecisionBodySchema = z.discriminatedUnion('decision', [
  z.object({
    decision: z.literal('verified'),
    checklist: checklistSchema.extend({
      linkedinMatches: z.literal(true),
      roleConfirmed: z.literal(true),
    }),
    reason: decisionReasonSchema.optional(),
    version: versionSchema,
  }),
  z.object({
    decision: z.literal('refused'),
    reason: decisionReasonSchema,
    checklist: checklistSchema.optional(),
    version: versionSchema,
  }),
]);

export type MentorshipDecisionBody = z.output<typeof mentorshipDecisionBodySchema>;

export const mentorshipUndoBodySchema = z.object({
  decisionId: z.string().min(1).max(64),
  version: versionSchema,
});

export type MentorshipUndoBody = z.output<typeof mentorshipUndoBodySchema>;
