import { Inject, Injectable, Logger } from '@nestjs/common';
import { productRules } from '../../config/product-rules';
import { DatabaseService } from '../../database/database.service';
import { reminderWindow } from '../domain/reminder-window';
import {
  REMINDER_AUDIENCE_REPOSITORY,
  type ReminderAudienceRepository,
} from '../interfaces/reminder-audience.repository';
import { Notifier } from '../notifier';

@Injectable()
export class SendDailyRemindersUseCase {
  private readonly logger = new Logger(SendDailyRemindersUseCase.name);

  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(REMINDER_AUDIENCE_REPOSITORY) private readonly audience: ReminderAudienceRepository,
    @Inject(Notifier) private readonly notifier: Notifier,
  ) {}

  async execute(at: Date): Promise<number> {
    const window = reminderWindow(at, productRules.jobCatchUpMinutes);
    const userIds = await this.database.transaction((tx) =>
      this.audience.dailyReminderDue(tx, window),
    );
    let pushed = 0;
    for (const userId of userIds) {
      try {
        const message = await this.database.transaction((tx) =>
          this.notifier.notify(tx, {
            userId,
            kind: 'stage',
            preference: 'dailyReminder',
            title: 'Hora de estudar',
            body: 'Sua próxima tarefa está esperando. 15 minutos já contam o dia.',
            dedupeKey: `daily-reminder:${window.day}`,
            actorId: null,
            at,
          }),
        );
        await this.notifier.deliver(message);
        if (message) pushed += 1;
      } catch {
        this.logger.warn({ userId, job: 'daily-reminder' }, 'reminder failed for recipient');
      }
    }
    return pushed;
  }
}
