import { Inject, Injectable, Logger } from '@nestjs/common';
import { addDays, dayKey } from '../../common/sao-paulo-time';
import { productRules } from '../../config/product-rules';
import { DatabaseService } from '../../database/database.service';
import { inStreakRiskWindow } from '../domain/reminder-window';
import {
  REMINDER_AUDIENCE_REPOSITORY,
  type ReminderAudienceRepository,
} from '../interfaces/reminder-audience.repository';
import { Notifier } from '../notifier';

@Injectable()
export class WarnStreakRiskUseCase {
  private readonly logger = new Logger(WarnStreakRiskUseCase.name);

  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(REMINDER_AUDIENCE_REPOSITORY) private readonly audience: ReminderAudienceRepository,
    @Inject(Notifier) private readonly notifier: Notifier,
  ) {}

  async execute(at: Date): Promise<number> {
    if (!inStreakRiskWindow(at, productRules.streakRiskTime, productRules.jobCatchUpMinutes)) {
      return 0;
    }
    const today = dayKey(at);
    const userIds = await this.database.transaction((tx) =>
      this.audience.streakAtRisk(tx, today, addDays(today, -1)),
    );
    let pushed = 0;
    for (const userId of userIds) {
      try {
        const message = await this.database.transaction((tx) =>
          this.notifier.notify(tx, {
            userId,
            kind: 'streak',
            preference: 'streakAtRisk',
            title: 'Seu streak está em risco',
            body: 'Estude 15 minutos até a meia-noite para manter a sequência.',
            dedupeKey: `streak-risk:${today}`,
            actorId: null,
            at,
          }),
        );
        await this.notifier.deliver(message);
        if (message) pushed += 1;
      } catch {
        this.logger.warn({ userId, job: 'streak-risk' }, 'streak warning failed for user');
      }
    }
    return pushed;
  }
}
