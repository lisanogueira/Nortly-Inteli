import { useEffect, useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { mentorsQueries } from '../services/mentors.queries';
import type { MentorStatus } from '../interfaces/mentor.interface';
export function useMentors() {
  const [filter, setFilter] = useState<MentorStatus>('pending');
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQ(search);
    }, 300);
    return () => {
      window.clearTimeout(timer);
    };
  }, [search]);
  const query = useInfiniteQuery(mentorsQueries.list({ status: filter, q }));
  const rows = query.data?.pages.flatMap((page) => page.items) ?? [];
  const status = query.isPending
    ? 'loading'
    : query.isError
      ? 'error'
      : rows.length === 0
        ? 'empty'
        : 'success';
  return { query, filter, setFilter, search, setSearch, rows, status };
}
