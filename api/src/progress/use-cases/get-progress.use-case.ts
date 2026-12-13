import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '../../common/clock';
import { dayKey } from '../../common/sao-paulo-time';
import { productRules } from '../../config/product-rules';
import { DatabaseService } from '../../database/database.service';
import type { Tx } from '../../database/tx';
import { activityLevels } from '../domain/activity';
import { bonusOf } from '../domain/bonus';
import type { HistoryEntry, ProgressOverview } from '../dtos/progress.dto';
import {
  STUDY_ACTIVITY_REPOSITORY,
  type StudyActivityRepository,
} from '../interfaces/study-activity.repository';
import { XP_EVENT_REPOSITORY, type XpEventRepository } from '../interfaces/xp-event.repository';
import { StudyDays } from '../study-days';
import { XpLedger } from '../xp-ledger';

const secondsPerMinute = 60;

interface TimedEntry {
  occurredAt: Date;
  entry: HistoryEntry;
}

@Injectable()
export class GetProgressUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(XpLedger) private readonly ledger: XpLedger,
    @Inject(StudyDays) private readonly studyDays: StudyDays,
    @Inject(XP_EVENT_REPOSITORY) private readonly events: XpEventRepository,
    @Inject(STUDY_ACTIVITY_REPOSITORY) private readonly activities: StudyActivityRepository,
  ) {}

  execute(userId: string): Promise<ProgressOverview> {
    return this.database.transaction(async (tx) => {
      const now = this.clock.now();
      const today = dayKey(now);
      const totals = await this.ledger.totals(tx, userId, now);
      const streak = await this.studyDays.streak(tx, userId, now);
      const counts = await this.activities.countsByDay(tx, userId);
      const bonusDays = await this.events.bonusDays(tx, userId);
      const history = await this.history(tx, userId);
      return {
        today,
        xp: { total: totals.total, ...totals.level },
        streak: {
          current: streak.current,
          record: streak.record,
          countedToday: streak.countedToday,
        },
        activity: activityLevels(counts, today, productRules.activityWindowDays),
        bonus: bonusOf(streak, bonusDays),
        timerMinutes: productRules.timerSecondsForStreak / secondsPerMinute,
        history,
      };
    });
  }

  private async history(tx: Tx, userId: string): Promise<HistoryEntry[]> {
    const limit = productRules.historyLimit;
    const events = await this.events.recent(tx, userId, limit);
    const timers = await this.activities.recentTimers(tx, userId, limit);
    const timed: TimedEntry[] = [
      ...events.map((event) => ({
        occurredAt: event.occurredAt,
        entry: {
          id: event.id,
          date: dayKey(event.occurredAt),
          kind: event.kind,
          title: event.title,
          detail: event.detail,
          xp: event.xp,
        },
      })),
      ...timers.map((timer) => ({
        occurredAt: timer.occurredAt,
        entry: {
          id: timer.id,
          date: dayKey(timer.occurredAt),
          kind: 'timer' as const,
          title: 'Timer de estudo',
          detail: `${Math.round((timer.activeSeconds ?? 0) / secondsPerMinute)} min concluídos`,
          xp: 0,
        },
      })),
    ];
    return timed
      .sort((a, b) => b.occurredAt.getTime() - a.occurredAt.getTime())
      .slice(0, limit)
      .map((item) => item.entry);
  }
}
