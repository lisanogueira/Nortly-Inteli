import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query';
import { auditService } from './audit.service';
import { teamService } from './team.service';
import type { AuditFilters } from '../interfaces/audit.interface';

export const teamKeys = { all: ['admin-team'] as const };

export const teamQueries = {
  detail: () => queryOptions({ queryKey: teamKeys.all, queryFn: teamService.get }),
};

export const auditQueries = {
  list: (filters: AuditFilters) =>
    infiniteQueryOptions({
      queryKey: ['admin-audit', filters],
      queryFn: ({ pageParam }) => auditService.list(filters, pageParam),
      initialPageParam: null as string | null,
      getNextPageParam: (page) => page.nextCursor,
    }),
};
