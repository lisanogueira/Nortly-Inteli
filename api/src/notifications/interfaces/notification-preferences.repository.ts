import type { Tx } from '../../database/tx';

export type PreferenceKey =
  'dailyReminder' | 'streakAtRisk' | 'communityReplies' | 'studyRooms' | 'mentors';

export interface NotificationPreferences extends Record<PreferenceKey, boolean> {
  reminderTime: string;
}

export interface NotificationPreferencesPatch extends Partial<Record<PreferenceKey, boolean>> {
  reminderTime?: string;
}

export interface NotificationPreferencesRepository {
  find(tx: Tx, userId: string): Promise<NotificationPreferences>;
  save(
    tx: Tx,
    userId: string,
    patch: NotificationPreferencesPatch,
  ): Promise<NotificationPreferences>;
}

export const NOTIFICATION_PREFERENCES_REPOSITORY = Symbol('NOTIFICATION_PREFERENCES_REPOSITORY');
