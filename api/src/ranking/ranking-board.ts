import { Inject, Injectable } from '@nestjs/common';
import { previousWeekRange, weekRange } from '../common/sao-paulo-time';
import { productRules } from '../config/product-rules';
import type { Tx } from '../database/tx';
import { rankWeekly, type RankedWeek } from './domain/rank';
import { WEEKLY_XP_REPOSITORY, type WeeklyXpRepository } from './interfaces/weekly-xp.repository';

export type RankingWeek = 'current' | 'last';

@Injectable()
export class RankingBoard {
  constructor(@Inject(WEEKLY_XP_REPOSITORY) private readonly weeklyXp: WeeklyXpRepository) {}

  async weekly(
    tx: Tx,
    user: { id: string; name: string },
    week: RankingWeek,
    at: Date,
  ): Promise<RankedWeek> {
    const range = week === 'current' ? weekRange(at) : previousWeekRange(at);
    const rows = await this.weeklyXp.totals(tx, range);
    return rankWeekly(rows, user, productRules.rankingTopSize);
  }
}
