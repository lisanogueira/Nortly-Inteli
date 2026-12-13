import { z } from 'zod';
import { stickerIdSchema } from '@/features/album';
import type { Person, PersonProfile } from '../interfaces/person.interface';
import { mentorSchema } from './mentor.schema';
import { careerIdSchema } from './post.schema';

export const personSchema = z.object({
  id: z.string(),
  name: z.string(),
  avatarUrl: z.string().nullable(),
  careerId: careerIdSchema.nullable(),
  title: z.string().nullable(),
  level: z.number().nullable(),
  streakDays: z.number().nullable(),
  stickers: z.array(z.object({ id: stickerIdSchema, unlockedAt: z.string() })),
  links: z.array(z.object({ kind: z.enum(['linkedin', 'github']), handle: z.string() })),
}) satisfies z.ZodType<Person>;

export const personProfileSchema = z.discriminatedUnion('visibility', [
  z.object({ visibility: z.literal('private'), id: z.string(), name: z.string() }),
  z.object({ visibility: z.literal('mentor'), mentor: mentorSchema }),
  z.object({ visibility: z.literal('person'), person: personSchema }),
]) satisfies z.ZodType<PersonProfile>;
