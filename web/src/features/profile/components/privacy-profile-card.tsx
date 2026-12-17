import { useTranslation } from 'react-i18next';
import { Card } from '@/shared/ui/card';
import type { IconName } from '@/shared/ui/icon-registry';
import { IconTile } from '@/shared/ui/icon-tile';
import { listRowClass } from '@/shared/ui/list-row';
import { Toggle } from '@/shared/ui/toggle';
import type {
  PrivacyChange,
  PrivacyKey,
  PrivacyPreview,
  PrivacySettings,
} from '../interfaces/profile.interface';

const rows: { key: PrivacyKey; icon: IconName }[] = [
  { key: 'showAvatar', icon: 'user' },
  { key: 'showCareer', icon: 'trail' },
  { key: 'showJobTitle', icon: 'document' },
  { key: 'showLevelStreak', icon: 'flame' },
  { key: 'showStickers', icon: 'album' },
  { key: 'showLinkedin', icon: 'linkedin' },
  { key: 'showGithub', icon: 'github' },
  { key: 'showRanking', icon: 'trophy' },
];

export interface PrivacyProfileCardProps {
  privacy: PrivacySettings;
  preview: PrivacyPreview;
  hasLinkedin: boolean;
  onToggle: (change: PrivacyChange) => void;
}

export function PrivacyProfileCard({
  privacy,
  preview,
  hasLinkedin,
  onToggle,
}: PrivacyProfileCardProps) {
  const { t } = useTranslation('profile');
  const bodies: Record<PrivacyKey, string> = {
    showAvatar: t('privacy.profile.showAvatar.body'),
    showCareer: t('privacy.profile.showCareer.body', { career: preview.careerName }),
    showJobTitle: t('privacy.profile.showJobTitle.body'),
    showLevelStreak: t('privacy.profile.showLevelStreak.body', {
      level: preview.level,
      count: preview.streakDays,
    }),
    showStickers: t('privacy.profile.showStickers.body'),
    showLinkedin: t('privacy.profile.showLinkedin.body'),
    showGithub: t('privacy.profile.showGithub.body'),
    showRanking: t('privacy.profile.showRanking.body'),
  };
  return (
    <Card padding="none" className="gap-0 px-7 py-3">
      <h2 className="pt-3.5 pb-0.5 text-t3 font-extrabold">{t('privacy.profile.title')}</h2>
      <p className="pb-1.5 text-sm text-muted">{t('privacy.profile.intro')}</p>
      {rows
        .filter((row) => hasLinkedin || row.key !== 'showLinkedin')
        .map((row) => (
          <div key={row.key} className={listRowClass}>
            <IconTile icon={row.icon} />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-lab font-bold">{t(`privacy.profile.${row.key}.title`)}</span>
              <span className="text-sm text-muted">{bodies[row.key]}</span>
            </span>
            <Toggle
              checked={privacy[row.key]}
              label={t(`privacy.profile.${row.key}.title`)}
              onChange={(value) => {
                onToggle({ key: row.key, value });
              }}
            />
          </div>
        ))}
    </Card>
  );
}
