import { Injectable } from '@nestjs/common';
import { productRules } from '../../config/product-rules';
import type { Tx } from '../../database/tx';
import type {
  NotificationPreferences,
  NotificationPreferencesPatch,
  NotificationPreferencesRepository,
} from '../interfaces/notification-preferences.repository';

@Injectable()
export class PrismaNotificationPreferencesRepository implements NotificationPreferencesRepository {
  async find(tx: Tx, userId: string): Promise<NotificationPreferences> {
    const row = await tx.notificationPreference.findUnique({ where: { userId } });
    const onboarding = await tx.onboardingProfile.findUnique({
      where: { userId },
      select: { reminderTime: true },
    });
    return {
      dailyReminder: row?.dailyReminder ?? true,
      streakAtRisk: row?.streakAtRisk ?? true,
      communityReplies: row?.communityReplies ?? true,
      studyRooms: row?.studyRooms ?? true,
      mentors: row?.mentors ?? false,
      reminderTime:
        row?.reminderTime ?? onboarding?.reminderTime ?? productRules.defaultReminderTime,
    };
  }

  async save(
    tx: Tx,
    userId: string,
    patch: NotificationPreferencesPatch,
  ): Promise<NotificationPreferences> {
    await tx.notificationPreference.upsert({
      where: { userId },
      create: { userId, ...patch },
      update: patch,
    });
    return this.find(tx, userId);
  }
}
