import { keepPreviousData, queryOptions } from '@tanstack/react-query';
import type { RankingWeek } from '../interfaces/ranking.interface';
import { rankingService } from './ranking.service';

export const rankingKeys = {
  all: ['ranking'] as const,
  weekly: (week: RankingWeek) => [...rankingKeys.all, 'weekly', week] as const,
};

export function weeklyRankingQueryOptions(week: RankingWeek) {
  return queryOptions({
    queryKey: rankingKeys.weekly(week),
    queryFn: () => rankingService.weekly(week),
    placeholderData: keepPreviousData,
  });
}
