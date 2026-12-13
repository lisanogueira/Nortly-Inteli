import { Inject, Injectable } from '@nestjs/common';
import {
  PLAN_TIER_READER,
  USER_REPOSITORY,
  type PlanTierReader,
  type UserRepository,
} from '../../auth';
import { UnauthorizedError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { productRules } from '../../config/product-rules';
import { DatabaseService } from '../../database/database.service';
import { Notifier } from '../../notifications';
import { Avatars } from '../../profile';
import { StudyDays, XpLedger } from '../../progress';
import { RankingBoard } from '../../ranking';
import { RoomFacts } from '../../rooms';
import { Trails } from '../../trail';
import type { ShellSummary } from '../dtos/summary.dto';

const rivalsShown = 3;

@Injectable()
export class GetShellSummaryUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(PLAN_TIER_READER) private readonly planTiers: PlanTierReader,
    @Inject(Avatars) private readonly avatars: Avatars,
    @Inject(XpLedger) private readonly ledger: XpLedger,
    @Inject(StudyDays) private readonly studyDays: StudyDays,
    @Inject(Trails) private readonly trails: Trails,
    @Inject(RankingBoard) private readonly board: RankingBoard,
    @Inject(RoomFacts) private readonly rooms: RoomFacts,
    @Inject(Notifier) private readonly notifier: Notifier,
  ) {}

  execute(userId: string): Promise<ShellSummary> {
    return this.database.transaction(async (tx) => {
      const now = this.clock.now();
      const user = await this.users.findById(tx, userId);
      if (!user) throw new UnauthorizedError('unauthenticated', 'Authentication required');
      const { career, state } = await this.trails.require(tx, userId);
      const avatarUrl = await this.avatars.ownUrl(tx, userId);
      const totals = await this.ledger.totals(tx, userId, now);
      const streak = await this.studyDays.streak(tx, userId, now);
      const ranked = await this.board.weekly(tx, user, 'current', now);
      const tier = await this.planTiers.tierOf(tx, userId);
      const studyRoom = await this.rooms.pickForSummary(tx, userId, career.id, now);
      const unread = await this.notifier.unreadCount(tx, userId);
      const next = state.nextTask;
      return {
        user: { name: user.name, avatarUrl },
        career: { id: career.id, name: career.name },
        streak: {
          current: streak.current,
          record: streak.record,
          atRisk: streak.current > 0 && !streak.countedToday,
        },
        xp: {
          total: totals.total,
          weekly: totals.weekly,
          level: totals.level.level,
          progressPercent: totals.level.progressPercent,
          toNextLevel: totals.level.toNextLevel,
        },
        nextTask: next && {
          id: next.id,
          headline: next.headline,
          minutes: next.minutes,
          xp: next.xp,
        },
        studyRoom,
        ranking: {
          top: ranked.top
            .filter((entry) => !entry.isMe)
            .slice(0, rivalsShown)
            .map(({ position, nickname, xp }) => ({ position, nickname, xp })),
          me: { position: ranked.me.position, nickname: ranked.me.nickname, xp: ranked.me.xp },
        },
        plan: {
          tier,
          aiMonthlyLimit:
            tier === 'paid' ? productRules.aiPaidMonthlyLimit : productRules.aiFreeMonthlyLimit,
        },
        unreadNotifications: unread,
      };
    });
  }
}
