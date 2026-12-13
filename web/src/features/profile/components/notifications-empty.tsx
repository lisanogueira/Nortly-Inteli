import { useTranslation } from 'react-i18next';
import { StatePanel } from '@/shared/ui/state-panel';

export interface NotificationsEmptyProps {
  maxPerDay: number;
}

export function NotificationsEmpty({ maxPerDay }: NotificationsEmptyProps) {
  const { t } = useTranslation('profile');
  return (
    <StatePanel
      icon="bell"
      title={t('notifications.center.emptyTitle')}
      description={t('notifications.center.emptyBody', { count: maxPerDay })}
    />
  );
}
