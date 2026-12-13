import type {
  NotificationPreferences,
  NotificationPreferencesPatch,
  NotificationPreferencesRepository,
} from '../../src/notifications/interfaces/notification-preferences.repository';

const defaults: NotificationPreferences = {
  dailyReminder: true,
  streakAtRisk: true,
  communityReplies: true,
  studyRooms: true,
  mentors: false,
  reminderTime: '19:30',
};

export class FakeNotificationPreferencesRepository implements NotificationPreferencesRepository {
  readonly stored = new Map<string, NotificationPreferences>();

  find(_tx: unknown, userId: string): Promise<NotificationPreferences> {
    return Promise.resolve({ ...(this.stored.get(userId) ?? defaults) });
  }

  save(
    _tx: unknown,
    userId: string,
    patch: NotificationPreferencesPatch,
  ): Promise<NotificationPreferences> {
    const next = { ...(this.stored.get(userId) ?? defaults), ...patch };
    this.stored.set(userId, next);
    return Promise.resolve({ ...next });
  }
}
