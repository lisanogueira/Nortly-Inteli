import { z } from 'zod';

const daySchema = z.enum(['today', 'tomorrow']);
const focusSchema = z.union([z.literal(25), z.literal(50)]);

export const roomSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  careerId: z.string(),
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
});

export type RoomSummary = z.output<typeof roomSummarySchema>;

export const roomListSchema = z.object({ rooms: z.array(roomSummarySchema) });

export type RoomList = z.output<typeof roomListSchema>;

export const roomDetailSchema = z.object({
  id: z.string(),
  name: z.string(),
  careerId: z.string(),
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
      avatarUrl: z.string().nullable(),
      isMentor: z.boolean(),
      isMe: z.boolean(),
      minutes: z.number(),
    }),
  ),
  interested: z.array(z.object({ id: z.string(), name: z.string() })),
  reminded: z.boolean(),
  focusEndsAt: z.string(),
  streakMinutes: z.number(),
  session: z.object({ joinedAt: z.string(), streakCounted: z.boolean() }).nullable(),
});

export type RoomDetail = z.output<typeof roomDetailSchema>;

export const roomBodySchema = z.object({
  name: z.string().trim().min(3).max(60),
  careerId: z.string().min(1),
  day: daySchema,
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  focusMinutes: focusSchema,
});

export type RoomBody = z.output<typeof roomBodySchema>;

export const remindResultSchema = z.object({ reminded: z.boolean() });

export type RemindResult = z.output<typeof remindResultSchema>;

export const okSchema = z.object({ ok: z.literal(true) });

export type Ok = z.output<typeof okSchema>;

export const studyMinutesResultSchema = z.object({
  streakCounted: z.boolean(),
  streakDays: z.number(),
});

export type StudyMinutesResult = z.output<typeof studyMinutesResultSchema>;
