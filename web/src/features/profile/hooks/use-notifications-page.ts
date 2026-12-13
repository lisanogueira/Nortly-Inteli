import { useQuery } from '@tanstack/react-query';
import { useShellSummary } from '@/features/shell';
import type {
  NotificationCenter,
  NotificationPreferences,
  StreakBanner,
} from '../interfaces/notifications.interface';
import { notificationsQueryOptions, preferencesQueryOptions } from '../services/profile.queries';

export type NotificationsPageState =
  | { status: 'loading' }
  | { status: 'error'; retry: () => void }
  | {
      status: 'success';
      preferences: NotificationPreferences;
      center: NotificationCenter;
      streakBanner: StreakBanner | null;
    };

export function useNotificationsPage(): NotificationsPageState {
  const preferences = useQuery(preferencesQueryOptions());
  const center = useQuery(notificationsQueryOptions());
  const shell = useShellSummary();
  if (preferences.isPending || center.isPending) return { status: 'loading' };
  if (preferences.isError || center.isError) {
    return {
      status: 'error',
      retry: () => {
        void preferences.refetch();
        void center.refetch();
      },
    };
  }
  const summary = shell.status === 'success' ? shell.summary : null;
  const streakBanner: StreakBanner | null =
    summary?.streak.atRisk === true
      ? { days: summary.streak.current, nextTaskId: summary.nextTask?.id ?? null }
      : null;
  return { status: 'success', preferences: preferences.data, center: center.data, streakBanner };
}
