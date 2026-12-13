import { queryOptions } from '@tanstack/react-query';
import { progressService } from './progress.service';

export const progressKeys = {
  all: ['progress'] as const,
  overview: () => [...progressKeys.all, 'overview'] as const,
};

export function progressQueryOptions() {
  return queryOptions({
    queryKey: progressKeys.overview(),
    queryFn: () => progressService.overview(),
  });
}
