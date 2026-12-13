import { useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { casesQueries } from '../services/cases.queries';
import type { CaseListFilters } from '../interfaces/case.interface';

const initialFilters: CaseListFilters = { status: 'open', targetType: null, overdue: false };

export function useCases() {
  const [filters, setFilters] = useState<CaseListFilters>(initialFilters);
  const query = useInfiniteQuery(casesQueries.list(filters));
  const rows = query.data?.pages.flatMap((page) => page.items) ?? [];
  const status = query.isPending
    ? 'loading'
    : query.isError
      ? 'error'
      : rows.length === 0
        ? 'empty'
        : 'success';
  const change = (patch: Partial<CaseListFilters>) => {
    setFilters((current) => ({ ...current, ...patch }));
  };
  return { query, filters, change, rows, status };
}
