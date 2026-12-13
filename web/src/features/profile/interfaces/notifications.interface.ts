export type PreferenceKey =
  'dailyReminder' | 'streakAtRisk' | 'communityReplies' | 'studyRooms' | 'mentors';

export type PreferenceToggles = Record<PreferenceKey, boolean>;

export interface NotificationPreferences extends PreferenceToggles {
  reminderTime: string;
  streakRiskTime: string;
  maxPerDay: number;
}

export type NotificationPreferencesPatch = Partial<PreferenceToggles> & {
  reminderTime?: string;
};

export type NotificationKind = 'streak' | 'community' | 'room' | 'stage' | 'mentorship';

export interface NotificationItem {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
}

export interface NotificationCenter {
  items: NotificationItem[];
}

export type BrowserPermission = 'default' | 'granted' | 'denied' | 'unsupported';

export interface ReminderFormValues {
  time: string;
}

export interface NotificationEntry extends NotificationItem {
  timeLabel: string;
}

export interface StreakBanner {
  days: number;
  nextTaskId: string | null;
}
