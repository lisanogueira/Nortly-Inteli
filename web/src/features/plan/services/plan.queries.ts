import { queryOptions } from '@tanstack/react-query';
import { planService } from './plan.service';

export const planKeys = {
  all: ['plan'] as const,
  overview: () => [...planKeys.all, 'overview'] as const,
};

export function planQueryOptions() {
  return queryOptions({
    queryKey: planKeys.overview(),
    queryFn: () => planService.overview(),
  });
}
