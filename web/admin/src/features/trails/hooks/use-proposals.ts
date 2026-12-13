import { useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { proposalsQueries } from '../services/proposals.queries';
import type { ProposalStatus } from '../interfaces/proposal.interface';

export function useProposals() {
  const [filter, setFilter] = useState<ProposalStatus>('review');
  const query = useInfiniteQuery(proposalsQueries.list({ status: filter }));
  const rows = query.data?.pages.flatMap((page) => page.items) ?? [];
  const status = query.isPending
    ? 'loading'
    : query.isError
      ? 'error'
      : rows.length === 0
        ? 'empty'
        : 'success';
  return { query, filter, setFilter, rows, status };
}
