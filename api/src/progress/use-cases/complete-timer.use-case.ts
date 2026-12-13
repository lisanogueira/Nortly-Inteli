import { Inject, Injectable } from '@nestjs/common';
import { UnprocessableError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { productRules } from '../../config/product-rules';
import { DatabaseService } from '../../database/database.service';
import { retryOnUniqueViolation } from '../../database/retry-unique-violation';
import type { TimerCompletion } from '../dtos/progress.dto';
import { StudyDays } from '../study-days';

@Injectable()
export class CompleteTimerUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(StudyDays) private readonly studyDays: StudyDays,
  ) {}

  async execute(userId: string, activeSeconds: number): Promise<TimerCompletion> {
    if (activeSeconds < productRules.timerSecondsForStreak) {
      throw new UnprocessableError('timer_incomplete', 'Timer shorter than the required minutes');
    }
    const occurredAt = this.clock.now();
    return retryOnUniqueViolation(() =>
      this.database.transaction((tx) =>
        this.studyDays.record(tx, userId, { kind: 'timer', occurredAt, activeSeconds }),
      ),
    );
  }
}
