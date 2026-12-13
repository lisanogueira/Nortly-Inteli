import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { formatRelativeTime } from '@/shared/lib/format';
import { useToast } from '@/shared/ui/toast-context';
import type { NotificationCenter, NotificationEntry } from '../interfaces/notifications.interface';
import { profileKeys } from '../services/profile.queries';
import { profileService } from '../services/profile.service';
import { summaryKeys } from '@/features/shell';

function sameDay(left: Date, right: Date): boolean {
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  );
}

function clockLabel(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}h${String(date.getMinutes()).padStart(2, '0')}`;
}

export function useNotificationCenter(center: NotificationCenter) {
  const { t } = useTranslation('profile');
  const toast = useToast();
  const queryClient = useQueryClient();
  const markRead = useMutation({
    mutationFn: (id: string) => profileService.markRead(id),
    onSuccess: (next) => {
      queryClient.setQueryData(profileKeys.notifications(), next);
      void queryClient.invalidateQueries({ queryKey: summaryKeys.all });
    },
    onError: () => {
      toast.error(t('notifications.center.markError'));
    },
  });
  const now = new Date();
  const entries: NotificationEntry[] = center.items.map((item) => {
    const created = new Date(item.createdAt);
    return {
      ...item,
      timeLabel: sameDay(created, now)
        ? formatRelativeTime(item.createdAt, now)
        : t('notifications.center.yesterdayAt', { time: clockLabel(created) }),
    };
  });
  return {
    entries,
    markRead: (id: string) => {
      markRead.mutate(id);
    },
  };
}

export type NotificationCenterController = ReturnType<typeof useNotificationCenter>;
