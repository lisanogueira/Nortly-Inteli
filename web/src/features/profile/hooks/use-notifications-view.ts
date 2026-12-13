import { useState } from 'react';
import type {
  NotificationCenter,
  NotificationPreferences,
} from '../interfaces/notifications.interface';
import { useBrowserNotifications } from './use-browser-notifications';
import { useNotificationCenter } from './use-notification-center';
import { usePreferenceToggle } from './use-preference-toggle';
import { useReminderForm } from './use-reminder-form';

export type NotificationsTab = 'center' | 'preferences' | 'reminder';

export function useNotificationsView(
  preferences: NotificationPreferences,
  center: NotificationCenter,
) {
  const [tab, setTab] = useState<NotificationsTab>('center');
  return {
    tab,
    setTab,
    browser: useBrowserNotifications(),
    toggle: usePreferenceToggle(),
    reminder: useReminderForm(preferences.reminderTime),
    center: useNotificationCenter(center),
  };
}
