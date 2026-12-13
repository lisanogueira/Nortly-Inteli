import { z } from 'zod';

export const notificationPreferencesSchema = z.object({
  dailyReminder: z.boolean(),
  streakAtRisk: z.boolean(),
  communityReplies: z.boolean(),
  studyRooms: z.boolean(),
  mentors: z.boolean(),
  reminderTime: z.string(),
  streakRiskTime: z.string(),
  maxPerDay: z.number(),
});

export type NotificationPreferencesView = z.output<typeof notificationPreferencesSchema>;

export const preferencesPatchSchema = z
  .object({
    dailyReminder: z.boolean(),
    streakAtRisk: z.boolean(),
    communityReplies: z.boolean(),
    studyRooms: z.boolean(),
    mentors: z.boolean(),
    reminderTime: z.string(),
  })
  .partial();

export type PreferencesPatch = z.output<typeof preferencesPatchSchema>;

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
});

export type NotificationCenter = z.output<typeof notificationCenterSchema>;
