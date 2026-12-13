import { z } from 'zod';
import type { RoomDetail, RoomSummary, StudyMinutesResult } from '../interfaces/room.interface';
import { careerIdSchema } from './post.schema';

const daySchema = z.enum(['today', 'tomorrow']);
const focusSchema = z.union([z.literal(25), z.literal(50)]);

export const roomSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  careerId: careerIdSchema,
  time: z.string(),
  day: daySchema,
  slot: z.enum(['now', 'tonight', 'tomorrow']),
  focusMinutes: focusSchema,
  status: z.enum(['live', 'scheduled', 'full']),
  studyingCount: z.number(),
  interestedCount: z.number(),
  reminded: z.boolean(),
  joined: z.boolean(),
  capacity: z.number(),
}) satisfies z.ZodType<RoomSummary>;

export const roomListSchema = z.object({ rooms: z.array(roomSummarySchema) });

export const roomDetailSchema = z.object({
  id: z.string(),
  name: z.string(),
  careerId: careerIdSchema,
  time: z.string(),
  day: daySchema,
  focusMinutes: focusSchema,
  capacity: z.number(),
  status: z.enum(['live', 'scheduled', 'full', 'cancelled']),
  creatorName: z.string(),
  isCreator: z.boolean(),
  participants: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      isMentor: z.boolean(),
      isMe: z.boolean(),
      minutes: z.number(),
      avatarUrl: z.string().nullable(),
    }),
  ),
  interested: z.array(z.object({ id: z.string(), name: z.string() })),
  reminded: z.boolean(),
  focusEndsAt: z.string(),
  streakMinutes: z.number(),
  session: z.object({ joinedAt: z.string(), streakCounted: z.boolean() }).nullable(),
}) satisfies z.ZodType<RoomDetail>;

export const remindResultSchema = z.object({ reminded: z.boolean() });

export const studyMinutesResultSchema = z.object({
  streakCounted: z.boolean(),
  streakDays: z.number(),
}) satisfies z.ZodType<StudyMinutesResult>;
