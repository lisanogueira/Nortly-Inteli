import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query';
import { casesService } from './cases.service';
import type { CaseListFilters } from '../interfaces/case.interface';

export const casesQueries = {
  list: (filters: CaseListFilters) =>
    infiniteQueryOptions({
      queryKey: ['admin-cases', 'list', filters],
      queryFn: ({ pageParam }) => casesService.list(filters, pageParam),
      initialPageParam: null as string | null,
      getNextPageParam: (page) => page.nextCursor,
    }),
  detail: (id: string) =>
    queryOptions({ queryKey: ['admin-cases', id], queryFn: () => casesService.detail(id) }),
};
