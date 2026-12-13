import { http } from '@/shared/lib/http';
import type { RankingWeek, WeeklyRanking } from '../interfaces/ranking.interface';
import { weeklyRankingSchema } from '../schemas/ranking.schema';

export const rankingService = {
  async weekly(week: RankingWeek): Promise<WeeklyRanking> {
    const { data } = await http.get<unknown>('/ranking/weekly', { params: { week } });
    return weeklyRankingSchema.parse(data);
  },
};
