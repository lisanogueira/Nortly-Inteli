import { useTranslation } from 'react-i18next';
import { formatXp } from '@/shared/lib/format';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';
import { ProgressBar } from '@/shared/ui/progress-bar';
import { useLevelProgress } from '../hooks/use-level-progress';
import type { PrivacyPreview } from '../interfaces/profile.interface';

export interface LevelBlockProps {
  preview: PrivacyPreview;
  stickerCount: number;
}

export function LevelBlock({ preview, stickerCount }: LevelBlockProps) {
  const { t } = useTranslation('profile');
  const percent = useLevelProgress(preview);
  return (
    <Card tone="brasa" className="justify-center gap-2 pop-ink md:p-8">
      <span className="text-kick font-bold">{t('level.kicker', { level: preview.level })}</span>
      <span className="font-display text-t1 font-black">{formatXp(preview.xpTotal)}</span>
      <ProgressBar
        value={percent}
        tone="ink"
        track="tint"
        label={t('level.progress', { level: preview.level + 1 })}
      />
      <span>{t('level.toNext', { count: preview.xpToNextLevel, next: preview.level + 1 })}</span>
      <div className="mt-1.5 hidden flex-wrap gap-2 md:flex">
        <Chip tone="white">{t('level.streak', { count: preview.streakDays })}</Chip>
        <Chip tone="white">{t('level.stickers', { count: stickerCount })}</Chip>
      </div>
    </Card>
  );
}
