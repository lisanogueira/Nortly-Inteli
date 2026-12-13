import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Card } from '@/shared/ui/card';
import { IconTile } from '@/shared/ui/icon-tile';
import type { StreakBanner } from '../interfaces/notifications.interface';

export interface StreakBannerCardProps {
  banner: StreakBanner;
}

export function StreakBannerCard({ banner }: StreakBannerCardProps) {
  const { t } = useTranslation('profile');
  const cta = t('notifications.banner.cta');
  return (
    <Card tone="brasaTint" className="flex-row items-center gap-4.5">
      <IconTile icon="flame" tone="brasa" />
      <div className="min-w-0 flex-1">
        <div className="text-lab font-bold">
          {t('notifications.banner.title', { count: banner.days })}
        </div>
        <span className="text-ink-2">{t('notifications.banner.body')}</span>
      </div>
      {banner.nextTaskId ? (
        <Link
          to="/tarefas/$taskId"
          params={{ taskId: banner.nextTaskId }}
          className={buttonVariants()}
        >
          {cta}
        </Link>
      ) : (
        <Link to="/" className={buttonVariants()}>
          {cta}
        </Link>
      )}
    </Card>
  );
}
