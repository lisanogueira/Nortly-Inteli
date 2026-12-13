import { z } from 'zod';

export const mentorSchema = z.object({
  id: z.string(),
  name: z.string(),
  title: z.string(),
  careerId: z.string().nullable(),
  avatarUrl: z.string().nullable(),
  bio: z.string(),
  level: z.number().nullable(),
  streakDays: z.number().nullable(),
  links: z.array(z.object({ kind: z.enum(['linkedin', 'github']), handle: z.string() })),
  helpedCount: z.number(),
  trailsPublished: z.number(),
  answers: z.number(),
  recommendations: z.array(z.object({ title: z.string(), stage: z.string() })),
});

export const mentorListSchema = z.object({ mentors: z.array(mentorSchema) });

export type MentorList = z.output<typeof mentorListSchema>;

export const personSchema = z.object({
  id: z.string(),
  name: z.string(),
  avatarUrl: z.string().nullable(),
  careerId: z.string().nullable(),
  title: z.string().nullable(),
  level: z.number().nullable(),
  streakDays: z.number().nullable(),
  stickers: z.array(z.object({ id: z.string(), unlockedAt: z.string() })),
  links: z.array(z.object({ kind: z.enum(['linkedin', 'github']), handle: z.string() })),
});

export const personProfileSchema = z.discriminatedUnion('visibility', [
  z.object({ visibility: z.literal('private'), id: z.string(), name: z.string() }),
  z.object({ visibility: z.literal('mentor'), mentor: mentorSchema }),
  z.object({ visibility: z.literal('person'), person: personSchema }),
]);

export type PersonProfile = z.output<typeof personProfileSchema>;
