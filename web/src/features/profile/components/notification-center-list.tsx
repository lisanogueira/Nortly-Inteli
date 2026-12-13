import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { Card } from '@/shared/ui/card';
import type { NotificationEntry } from '../interfaces/notifications.interface';

export interface NotificationCenterListProps {
  entries: NotificationEntry[];
  onRead: (id: string) => void;
}

export function NotificationCenterList({ entries, onRead }: NotificationCenterListProps) {
  const { t } = useTranslation('profile');
  return (
    <Card padding="none" className="gap-0 px-7 py-3">
      <ul aria-label={t('notifications.center.list')} className="m-0 flex list-none flex-col p-0">
        {entries.map((entry) => (
          <li key={entry.id}>
            <button
              type="button"
              disabled={entry.read}
              onClick={() => {
                onRead(entry.id);
              }}
              className="flex min-h-[76px] w-full cursor-pointer items-center gap-3.5 border-0 bg-transparent p-0 text-left text-ink disabled:cursor-default"
            >
              <span
                aria-hidden="true"
                className={cn('size-3 flex-none rounded-6', entry.read ? 'bg-line' : 'bg-brasa')}
              />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-lab font-bold">
                  {entry.title}
                  {entry.read ? null : (
                    <span className="sr-only"> {t('notifications.center.unread')}</span>
                  )}
                </span>
                <span className="text-sm text-muted">{entry.body}</span>
              </span>
              <span className="text-sm text-muted">{entry.timeLabel}</span>
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}
