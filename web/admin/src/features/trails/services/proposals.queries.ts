import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query';
import { proposalsService } from './proposals.service';
import type { ProposalListFilters } from '../interfaces/proposal.interface';

export const proposalsQueries = {
  list: (filters: ProposalListFilters) =>
    infiniteQueryOptions({
      queryKey: ['admin-trails', 'proposals', 'list', filters],
      queryFn: ({ pageParam }) => proposalsService.list(filters, pageParam),
      initialPageParam: null as string | null,
      getNextPageParam: (page) => page.nextCursor,
    }),
  detail: (id: string) =>
    queryOptions({
      queryKey: ['admin-trails', 'proposals', 'detail', id],
      queryFn: () => proposalsService.detail(id),
    }),
};
