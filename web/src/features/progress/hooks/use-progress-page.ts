import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useShellSummary, type ShellSummary } from '@/features/shell';
import type { HistoryDay, HistoryEntry, ProgressOverview } from '../interfaces/progress.interface';
import { progressQueryOptions } from '../services/progress.queries';

const dayMs = 24 * 60 * 60 * 1000;

export type ProgressPageState =
  | { status: 'loading' }
  | { status: 'error'; retry: () => void }
  | { status: 'empty' }
  | {
      status: 'success';
      overview: ProgressOverview;
      days: HistoryDay[];
      ranking: ShellSummary['ranking'] | null;
    };

function parseDateKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1);
}

function useDayLabel(today: string): (date: string) => string {
  const { t } = useTranslation('progress');
  const weekdays = t('history.weekdays', { returnObjects: true });
  const months = t('history.months', { returnObjects: true });
  const todayTime = parseDateKey(today).getTime();
  return (date) => {
    const parsed = parseDateKey(date);
    const daysAgo = Math.round((todayTime - parsed.getTime()) / dayMs);
    if (daysAgo === 0) return t('history.today');
    if (daysAgo === 1) return t('history.yesterday');
    return t('history.dateLabel', {
      weekday: weekdays[parsed.getDay()] ?? '',
      day: parsed.getDate(),
      month: months[parsed.getMonth()] ?? '',
    });
  };
}

function groupByDay(entries: HistoryEntry[], labelFor: (date: string) => string): HistoryDay[] {
  const days: HistoryDay[] = [];
  for (const entry of entries) {
    const last = days[days.length - 1];
    if (last?.date === entry.date) {
      last.entries.push(entry);
      continue;
    }
    days.push({ date: entry.date, label: labelFor(entry.date), entries: [entry] });
  }
  return days;
}

export function useProgressPage(): ProgressPageState {
  const query = useQuery(progressQueryOptions());
  const summaryState = useShellSummary();
  const labelFor = useDayLabel(query.data?.today ?? '');

  if (query.isPending) return { status: 'loading' };
  if (query.isError) {
    return {
      status: 'error',
      retry: () => {
        void query.refetch();
      },
    };
  }
  const overview = query.data;
  if (overview.xp.total === 0 && overview.history.length === 0) {
    return { status: 'empty' };
  }
  return {
    status: 'success',
    overview,
    days: groupByDay(overview.history, labelFor),
    ranking: summaryState.status === 'success' ? summaryState.summary.ranking : null,
  };
}
