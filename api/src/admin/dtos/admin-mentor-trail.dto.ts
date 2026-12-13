import { z } from 'zod';

export const trailStatusSchema = z.enum(['review', 'approved', 'adjust', 'refused']);

export const mentorTrailListQuerySchema = z.object({
  status: trailStatusSchema.optional(),
  mentorId: z.string().trim().min(1).max(64).optional(),
  careerId: z.string().trim().min(1).max(64).optional(),
  cursor: z.string().min(1).max(512).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export interface MentorTrailListQuery {
  status?: z.output<typeof trailStatusSchema> | undefined;
  mentorId?: string | undefined;
  careerId?: string | undefined;
  cursor?: string | undefined;
  limit: number;
}

export const mentorTrailListItemSchema = z.strictObject({
  id: z.string(),
  name: z.string(),
  status: trailStatusSchema,
  mentor: z.strictObject({ id: z.string(), name: z.string() }),
  career: z.strictObject({ id: z.string(), name: z.string() }),
  submittedAt: z.string(),
  decidedAt: z.string().nullable(),
  version: z.number(),
});

export type MentorTrailListItem = z.output<typeof mentorTrailListItemSchema>;

export const mentorTrailListSchema = z.strictObject({
  items: z.array(mentorTrailListItemSchema),
  nextCursor: z.string().nullable(),
});

export type MentorTrailList = z.output<typeof mentorTrailListSchema>;

export const mentorTrailDetailSchema = mentorTrailListItemSchema.extend({
  steps: z.array(z.string()),
  previous: z.array(
    z.strictObject({ id: z.string(), submittedAt: z.string(), status: z.string() }),
  ),
  decisions: z.array(
    z.strictObject({
      id: z.string(),
      decision: z.string(),
      message: z.string().nullable(),
      actor: z.strictObject({ id: z.string(), name: z.string().nullable() }),
      decidedAt: z.string(),
    }),
  ),
  draftId: z.string().nullable(),
  undo: z.strictObject({ decisionId: z.string(), until: z.string() }).nullable(),
});

export type MentorTrailDetail = z.output<typeof mentorTrailDetailSchema>;

export const trailIdParamSchema = z.string().min(1).max(64);

const versionSchema = z.number().int().min(1);

export const mentorTrailDecisionBodySchema = z.object({
  decision: z.enum(['approved', 'adjust', 'refused']),
  message: z.string().trim().min(8).max(1000).optional(),
  version: versionSchema,
});

export type MentorTrailDecisionBody = z.output<typeof mentorTrailDecisionBodySchema>;

export const mentorTrailUndoBodySchema = z.object({
  decisionId: z.string().min(1).max(64),
  version: versionSchema,
});

export type MentorTrailUndoBody = z.output<typeof mentorTrailUndoBodySchema>;

export const convertTrailBodySchema = z.object({ version: versionSchema });

export type ConvertTrailBody = z.output<typeof convertTrailBodySchema>;
