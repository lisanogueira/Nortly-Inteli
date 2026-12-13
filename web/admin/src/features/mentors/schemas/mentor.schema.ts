import { z } from 'zod';
import type { MentorDetail, MentorListPage } from '../interfaces/mentor.interface';

const statusSchema = z.enum(['pending', 'verified', 'refused']);

const listItemSchema = z.object({
  userId: z.string(),
  name: z.string(),
  email: z.string(),
  jobTitle: z.string(),
  status: statusSchema,
  submittedAt: z.string(),
  dueAt: z.string().nullable(),
  decidedAt: z.string().nullable(),
  version: z.number(),
});

const checklistSchema = z.object({
  linkedinMatches: z.boolean(),
  roleConfirmed: z.boolean(),
  motivationAdequate: z.boolean(),
});

export const mentorListPageSchema = z.object({
  items: z.array(listItemSchema),
  nextCursor: z.string().nullable(),
}) satisfies z.ZodType<MentorListPage>;

export const mentorDetailSchema = listItemSchema.extend({
  linkedinUrl: z.string(),
  reason: z.string(),
  applications: z.array(
    z.object({
      id: z.string(),
      submittedAt: z.string(),
      status: z.string(),
      decidedAt: z.string().nullable(),
    }),
  ),
  decisions: z.array(
    z.object({
      id: z.string(),
      decision: z.enum(['verified', 'refused', 'undo']),
      reason: z.string().nullable(),
      checklist: checklistSchema.nullable(),
      actor: z.object({ id: z.string(), name: z.string().nullable() }),
      decidedAt: z.string(),
    }),
  ),
  undo: z.object({ decisionId: z.string(), until: z.string() }).nullable(),
  retryAvailableAt: z.string().nullable(),
}) satisfies z.ZodType<MentorDetail>;

export const mentorFormSchema = z.object({
  linkedinMatches: z.boolean(),
  roleConfirmed: z.boolean(),
  motivationAdequate: z.boolean(),
  reason: z.string().trim().max(500),
});

export type MentorForm = z.infer<typeof mentorFormSchema>;
