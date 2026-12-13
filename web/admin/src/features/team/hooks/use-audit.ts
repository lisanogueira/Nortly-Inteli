import { useEffect, useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import type { AuditFilters } from '../interfaces/audit.interface';
import { auditQueries } from '../services/team.queries';

const emptyFilters: AuditFilters = { action: '', targetType: '', from: '', to: '' };

export function useAudit() {
  const [filters, setFilters] = useState<AuditFilters>(emptyFilters);
  const [applied, setApplied] = useState<AuditFilters>(emptyFilters);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setApplied(filters);
    }, 300);
    return () => {
      window.clearTimeout(timer);
    };
  }, [filters]);
  const query = useInfiniteQuery(auditQueries.list(applied));
  const events = query.data?.pages.flatMap((page) => page.items) ?? [];
  const status = query.isPending
    ? 'loading'
    : query.isError
      ? 'error'
      : events.length === 0
        ? 'empty'
        : 'success';
  return {
    query,
    events,
    status,
    filters,
    setFilter: (key: keyof AuditFilters, value: string) => {
      setFilters((current) => ({ ...current, [key]: value }));
    },
  };
}
