import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import type { ShellSummary } from '@/features/shell';
import { formatXp } from '@/shared/lib/format';
import { Avatar } from '@/shared/ui/avatar';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Card } from '@/shared/ui/card';

const previewSize = 3;

export interface RankingPreviewCardProps {
  ranking: ShellSummary['ranking'];
}

export function RankingPreviewCard({ ranking }: RankingPreviewCardProps) {
  const { t } = useTranslation('progress');
  return (
    <Card className="min-w-[280px] flex-1 gap-1" aria-label={t('ranking.title')}>
      <h2 className="text-t2 font-extrabold">{t('ranking.title')}</h2>
      <span className="mb-1.5 text-sm text-muted">
        {t('ranking.position', { position: ranking.me.position })}
      </span>
      {ranking.top.slice(0, previewSize).map((entry) => (
        <div
          key={entry.position}
          className="flex min-h-[52px] items-center gap-3.5 border-t border-solid border-line first:border-t-0"
        >
          <span className="w-6 font-mono text-mono">{entry.position}</span>
          <Avatar name={entry.nickname} size="sm" tone="neutral" />
          <span className="flex-1 text-lab font-bold">{entry.nickname}</span>
          <span className="font-mono text-mono">{formatXp(entry.xp)}</span>
        </div>
      ))}
      <div className="flex min-h-[52px] items-center gap-3.5 rounded-16 bg-teal-tint px-2.5">
        <span className="w-6 font-mono text-mono">{ranking.me.position}</span>
        <Avatar name={ranking.me.nickname} size="sm" tone="teal" />
        <span className="flex-1 text-lab font-bold">{t('ranking.me')}</span>
        <span className="font-mono text-mono">{formatXp(ranking.me.xp)}</span>
      </div>
      <Link
        to="/ranking"
        className={`${buttonVariants({ variant: 'secondary', size: 'sm' })} mt-3 self-start`}
      >
        {t('ranking.all')}
      </Link>
    </Card>
  );
}
