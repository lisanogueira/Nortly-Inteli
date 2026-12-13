import { queryOptions } from '@tanstack/react-query';
import { summaryService } from './summary.service';

export const summaryKeys = {
  all: ['summary'] as const,
};

export function summaryQueryOptions() {
  return queryOptions({
    queryKey: summaryKeys.all,
    queryFn: () => summaryService.get(),
  });
}
