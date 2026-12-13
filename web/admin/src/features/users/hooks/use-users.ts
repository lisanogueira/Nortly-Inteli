import { useEffect, useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { usersQueries } from '../services/users.queries';
import { minimumSearchLength } from '../schemas/user.schema';
import type { UserStatus } from '../interfaces/user.interface';

export function useUsers() {
  const [status, setStatus] = useState<UserStatus | null>(null);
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
  const query = useInfiniteQuery(usersQueries.list({ q, status }));
  const rows = query.data?.pages.flatMap((page) => page.items) ?? [];
  const typed = search.trim().length;
  const searchTooShort = typed > 0 && typed < minimumSearchLength;
  const state = query.isPending
    ? 'loading'
    : query.isError
      ? 'error'
      : rows.length === 0
        ? 'empty'
        : 'success';
  return {
    query,
    minimumSearch: minimumSearchLength,
    status,
    setStatus,
    search,
    setSearch,
    searchTooShort,
    rows,
    state,
  };
}
