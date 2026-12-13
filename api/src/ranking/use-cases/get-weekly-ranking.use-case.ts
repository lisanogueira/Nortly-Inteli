import { Inject, Injectable } from '@nestjs/common';
import { USER_REPOSITORY, type UserRepository } from '../../auth';
import { UnauthorizedError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { weekRange } from '../../common/sao-paulo-time';
import { DatabaseService } from '../../database/database.service';
import { Trails } from '../../trail';
import type { WeeklyRanking, WeekQuery } from '../dtos/ranking.dto';
import { RankingBoard } from '../ranking-board';

const millisecondsPerDay = 86_400_000;

@Injectable()
export class GetWeeklyRankingUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(RankingBoard) private readonly board: RankingBoard,
    @Inject(Trails) private readonly trails: Trails,
  ) {}

  execute(userId: string, week: WeekQuery): Promise<WeeklyRanking> {
    return this.database.transaction(async (tx) => {
      const now = this.clock.now();
      const user = await this.users.findById(tx, userId);
      if (!user) throw new UnauthorizedError('unauthenticated', 'Authentication required');
      const ranked = await this.board.weekly(tx, user, week, now);
      const loaded = await this.trails.load(tx, userId);
      const resetsAt = weekRange(now).end;
      return {
        resetsAt: resetsAt.toISOString(),
        resetsInDays: Math.max(
          1,
          Math.ceil((resetsAt.getTime() - now.getTime()) / millisecondsPerDay),
        ),
        top: ranked.top,
        me: ranked.me,
        target: ranked.target,
        nextTaskXp: loaded?.state.nextTask?.xp ?? null,
      };
    });
  }
}
