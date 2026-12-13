import { useTranslation } from 'react-i18next';
import { formatNumber } from '@/shared/lib/format';
import { Card } from '@/shared/ui/card';
import { ProgressBar } from '@/shared/ui/progress-bar';
import type { ProgressOverview } from '../interfaces/progress.interface';

function StatCard({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <Card padding="none" className="min-w-0 flex-1 gap-0.5 px-7 py-6">
      <span className="text-kick font-semibold text-ink-2">{label}</span>
      <span className="font-display text-score font-extrabold">{value}</span>
      <span className="text-sm text-ink-2">{hint}</span>
    </Card>
  );
}

export interface OverviewCardsProps {
  overview: ProgressOverview;
}

export function OverviewCards({ overview }: OverviewCardsProps) {
  const { t } = useTranslation('progress');
  const { xp, streak } = overview;
  return (
    <div className="flex flex-none flex-wrap gap-5">
      <Card
        tone="brasa"
        padding="none"
        className="relative min-w-[260px] flex-[1.4] gap-0.5 overflow-hidden px-7 py-6"
      >
        <span
          aria-hidden="true"
          className="absolute -top-6 -right-6 size-[120px] rounded-full bg-violet"
        />
        <span className="relative text-kick font-bold">
          {t('xp.total')} · {t('xp.level', { level: xp.level })}
        </span>
        <span className="relative font-display text-hero font-extrabold">
          {formatNumber(xp.total)}
        </span>
        <ProgressBar
          value={xp.progressPercent}
          tone="ink"
          track="tint"
          label={t('xp.levelLabel')}
          className="relative my-1.5"
        />
        <span className="relative text-sm">
          {t('xp.toNext', { xp: formatNumber(xp.toNextLevel), level: xp.level + 1 })}
        </span>
      </Card>
      <StatCard
        label={t('streak.label')}
        value={t('streak.value', { count: streak.current })}
        hint={streak.countedToday ? t('streak.hintCounted') : t('streak.hintPending')}
      />
      <StatCard
        label={t('record.label')}
        value={t('streak.value', { count: streak.record })}
        hint={t('record.hint')}
      />
    </div>
  );
}
