import { z } from 'zod';
import type {
  NotificationCenter,
  NotificationPreferences,
  ReminderFormValues,
} from '../interfaces/notifications.interface';

export const notificationPreferencesSchema = z.object({
  dailyReminder: z.boolean(),
  streakAtRisk: z.boolean(),
  communityReplies: z.boolean(),
  studyRooms: z.boolean(),
  mentors: z.boolean(),
  reminderTime: z.string(),
  streakRiskTime: z.string(),
  maxPerDay: z.number(),
}) satisfies z.ZodType<NotificationPreferences>;

export const notificationCenterSchema = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      kind: z.enum(['streak', 'community', 'room', 'stage', 'mentorship']),
      title: z.string(),
      body: z.string(),
      createdAt: z.string(),
      read: z.boolean(),
    }),
  ),
}) satisfies z.ZodType<NotificationCenter>;

export const reminderFormSchema = z.object({
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Escolha um horário válido.'),
}) satisfies z.ZodType<ReminderFormValues>;
