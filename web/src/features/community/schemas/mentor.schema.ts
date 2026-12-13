import { z } from 'zod';
import type { Mentor } from '../interfaces/mentor.interface';
import { careerIdSchema } from './post.schema';

export const mentorSchema = z.object({
  id: z.string(),
  name: z.string(),
  title: z.string(),
  careerId: careerIdSchema.nullable(),
  avatarUrl: z.string().nullable(),
  bio: z.string(),
  level: z.number().nullable(),
  streakDays: z.number().nullable(),
  links: z.array(z.object({ kind: z.enum(['linkedin', 'github']), handle: z.string() })),
  helpedCount: z.number(),
  trailsPublished: z.number(),
  answers: z.number(),
  recommendations: z.array(z.object({ title: z.string(), stage: z.string() })),
}) satisfies z.ZodType<Mentor>;

export const mentorListSchema = z.object({ mentors: z.array(mentorSchema) });
