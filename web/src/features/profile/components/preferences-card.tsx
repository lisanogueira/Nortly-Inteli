import { useTranslation } from 'react-i18next';
import { Card } from '@/shared/ui/card';
import type { IconName } from '@/shared/ui/icon-registry';
import { IconTile } from '@/shared/ui/icon-tile';
import { listRowClass } from '@/shared/ui/list-row';
import { Toggle } from '@/shared/ui/toggle';
import type { NotificationPreferences, PreferenceKey } from '../interfaces/notifications.interface';

type RowTone = 'sunken' | 'brasaTint';
type VisibleKey = Exclude<PreferenceKey, 'mentors'>;

const rows: { key: VisibleKey; icon: IconName; tone: RowTone }[] = [
  { key: 'dailyReminder', icon: 'bell', tone: 'sunken' },
  { key: 'streakAtRisk', icon: 'flame', tone: 'brasaTint' },
  { key: 'communityReplies', icon: 'chat', tone: 'sunken' },
  { key: 'studyRooms', icon: 'users', tone: 'sunken' },
];

export interface PreferencesCardProps {
  preferences: NotificationPreferences;
  onToggle: (key: PreferenceKey, value: boolean) => void;
}

export function PreferencesCard({ preferences, onToggle }: PreferencesCardProps) {
  const { t } = useTranslation('profile');
  const bodies: Record<VisibleKey, string> = {
    dailyReminder: t('notifications.preferences.dailyReminder.body', {
      time: preferences.reminderTime,
    }),
    streakAtRisk: t('notifications.preferences.streakAtRisk.body', {
      time: preferences.streakRiskTime,
    }),
    communityReplies: t('notifications.preferences.communityReplies.body'),
    studyRooms: t('notifications.preferences.studyRooms.body'),
  };
  return (
    <Card padding="none" className="gap-0 px-7 py-3">
      <h2 className="pt-3.5 pb-1.5 text-t3 font-extrabold">
        {t('notifications.preferences.title')}
      </h2>
      {rows.map((row) => (
        <div key={row.key} className={listRowClass}>
          <IconTile icon={row.icon} tone={row.tone} />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-lab font-bold">
              {t(`notifications.preferences.${row.key}.title`)}
            </span>
            <span className="text-sm text-muted">{bodies[row.key]}</span>
          </span>
          <Toggle
            checked={preferences[row.key]}
            label={t(`notifications.preferences.${row.key}.title`)}
            onChange={(value) => {
              onToggle(row.key, value);
            }}
          />
        </div>
      ))}
      <p className="py-3 text-sm text-muted">
        {t('notifications.preferences.limit', { count: preferences.maxPerDay })}
      </p>
    </Card>
  );
}
