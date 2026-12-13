import { useTranslation } from 'react-i18next';
import { Segmented } from '@/shared/ui/segmented';
import { NotificationCenterList } from '../components/notification-center-list';
import { PermissionBanner } from '../components/permission-banner';
import { PreferencesCard } from '../components/preferences-card';
import { ReminderTimeCard } from '../components/reminder-time-card';
import { StreakBannerCard } from '../components/streak-banner';
import { useNotificationsView, type NotificationsTab } from '../hooks/use-notifications-view';
import type {
  NotificationCenter,
  NotificationPreferences,
  StreakBanner,
} from '../interfaces/notifications.interface';
import { NotificationsEmpty } from '../components/notifications-empty';

export interface NotificationsViewProps {
  preferences: NotificationPreferences;
  center: NotificationCenter;
  streakBanner: StreakBanner | null;
}

export function NotificationsView({ preferences, center, streakBanner }: NotificationsViewProps) {
  const { t } = useTranslation('profile');
  const view = useNotificationsView(preferences, center);
  const options: { value: NotificationsTab; label: string }[] = [
    { value: 'center', label: t('notifications.tabs.center') },
    { value: 'preferences', label: t('notifications.tabs.preferences') },
    { value: 'reminder', label: t('notifications.tabs.reminder') },
  ];
  return (
    <div className="flex flex-col gap-6">
      <Segmented
        options={options}
        value={view.tab}
        label={t('notifications.tabsLabel')}
        onChange={view.setTab}
      />
      {view.tab === 'center' ? (
        <div className="flex flex-col gap-3.5">
          {streakBanner ? <StreakBannerCard banner={streakBanner} /> : null}
          {view.center.entries.length === 0 ? (
            <NotificationsEmpty maxPerDay={preferences.maxPerDay} />
          ) : (
            <NotificationCenterList entries={view.center.entries} onRead={view.center.markRead} />
          )}
        </div>
      ) : null}
      {view.tab === 'preferences' ? (
        <div className="flex flex-col gap-6">
          <PreferencesCard preferences={preferences} onToggle={view.toggle} />
          <PermissionBanner permission={view.browser.permission} onEnable={view.browser.request} />
        </div>
      ) : null}
      {view.tab === 'reminder' ? <ReminderTimeCard reminder={view.reminder} /> : null}
    </div>
  );
}
