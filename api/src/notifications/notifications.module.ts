import { Module } from '@nestjs/common';
import { AuthModule } from '../auth';
import { CLOCK, systemClock } from '../common/clock';
import { NotificationsController } from './controllers/notifications.controller';
import { NOTIFICATION_PREFERENCES_REPOSITORY } from './interfaces/notification-preferences.repository';
import { NOTIFICATION_REPOSITORY } from './interfaces/notification.repository';
import { PUSH_SENDER } from './interfaces/push-sender';
import { REMINDER_AUDIENCE_REPOSITORY } from './interfaces/reminder-audience.repository';
import { Notifier } from './notifier';
import { PrismaNotificationPreferencesRepository } from './repositories/prisma-notification-preferences.repository';
import { PrismaNotificationRepository } from './repositories/prisma-notification.repository';
import { PrismaReminderAudienceRepository } from './repositories/prisma-reminder-audience.repository';
import { LogPushSender } from './services/log-push-sender';
import { GetPreferencesUseCase } from './use-cases/get-preferences.use-case';
import { ListNotificationsUseCase } from './use-cases/list-notifications.use-case';
import { MarkNotificationReadUseCase } from './use-cases/mark-notification-read.use-case';
import { SendDailyRemindersUseCase } from './use-cases/send-daily-reminders.use-case';
import { UpdatePreferencesUseCase } from './use-cases/update-preferences.use-case';
import { WarnStreakRiskUseCase } from './use-cases/warn-streak-risk.use-case';

@Module({
  imports: [AuthModule],
  controllers: [NotificationsController],
  providers: [
    { provide: NOTIFICATION_REPOSITORY, useClass: PrismaNotificationRepository },
    {
      provide: NOTIFICATION_PREFERENCES_REPOSITORY,
      useClass: PrismaNotificationPreferencesRepository,
    },
    { provide: REMINDER_AUDIENCE_REPOSITORY, useClass: PrismaReminderAudienceRepository },
    { provide: PUSH_SENDER, useClass: LogPushSender },
    { provide: CLOCK, useValue: systemClock },
    Notifier,
    GetPreferencesUseCase,
    UpdatePreferencesUseCase,
    ListNotificationsUseCase,
    MarkNotificationReadUseCase,
    SendDailyRemindersUseCase,
    WarnStreakRiskUseCase,
  ],
  exports: [Notifier, SendDailyRemindersUseCase, WarnStreakRiskUseCase],
})
export class NotificationsModule {}
