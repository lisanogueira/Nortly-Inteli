import { Inject, Injectable } from '@nestjs/common';
import { newId } from '../common/ids';
import { dayKey } from '../common/sao-paulo-time';
import { productRules } from '../config/product-rules';
import type { Tx } from '../database/tx';
import { streakOf, type StreakView } from './domain/streak';
import {
  STUDY_ACTIVITY_REPOSITORY,
  type StudyActivityKind,
  type StudyActivityRepository,
} from './interfaces/study-activity.repository';
import { XpLedger } from './xp-ledger';

export interface StudyActivityInput {
  kind: StudyActivityKind;
  occurredAt: Date;
  activeSeconds?: number;
}

export interface StudyDayOutcome {
  streakCounted: boolean;
  streakDays: number;
  bonusXp: number;
}

@Injectable()
export class StudyDays {
  constructor(
    @Inject(STUDY_ACTIVITY_REPOSITORY) private readonly activities: StudyActivityRepository,
    @Inject(XpLedger) private readonly ledger: XpLedger,
  ) {}

  async record(tx: Tx, userId: string, activity: StudyActivityInput): Promise<StudyDayOutcome> {
    const day = dayKey(activity.occurredAt);
    const counts = await this.activities.countsByDay(tx, userId);
    const alreadyCounted = counts.has(day);
    await this.activities.create(tx, {
      id: newId(),
      userId,
      kind: activity.kind,
      day,
      activeSeconds: activity.activeSeconds ?? null,
      occurredAt: activity.occurredAt,
    });
    const { current } = streakOf([...counts.keys(), day], day);
    if (alreadyCounted) return { streakCounted: false, streakDays: current, bonusXp: 0 };
    const bonusXp = await this.awardBonus(tx, userId, day, current, activity.occurredAt);
    return { streakCounted: true, streakDays: current, bonusXp };
  }

  activeLearners(tx: Tx, from: Date, to: Date): Promise<number> {
    return this.activities.countActiveUsers(tx, from, to);
  }

  async streak(tx: Tx, userId: string, at: Date): Promise<StreakView> {
    const streaks = await this.streaksFor(tx, [userId], at);
    return streaks.get(userId) ?? streakOf([], dayKey(at));
  }

  async streaksFor(tx: Tx, userIds: readonly string[], at: Date): Promise<Map<string, StreakView>> {
    const counts = await this.activities.countsByDayFor(tx, userIds);
    const today = dayKey(at);
    return new Map(userIds.map((id) => [id, streakOf(counts.get(id)?.keys() ?? [], today)]));
  }

  private async awardBonus(
    tx: Tx,
    userId: string,
    day: string,
    streakDays: number,
    occurredAt: Date,
  ): Promise<number> {
    if (streakDays % productRules.streakBonusEveryDays !== 0) return 0;
    const granted = await this.ledger.award(tx, userId, {
      kind: 'bonus',
      sourceId: day,
      title: 'Bônus de 7 dias',
      detail: 'Sequência completa',
      xp: productRules.streakBonusXp,
      occurredAt,
    });
    return granted ? productRules.streakBonusXp : 0;
  }
}
