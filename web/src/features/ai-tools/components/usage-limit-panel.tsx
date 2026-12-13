import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import type { PlanTier } from '@/features/auth';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Icon } from '@/shared/ui/icon';
import { StatePanel } from '@/shared/ui/state-panel';

export interface UsageLimitPanelProps {
  paidTitle: string;
  tier: PlanTier;
  latest?: { score: number; suggestions: number } | null;
}

export function UsageLimitPanel({ paidTitle, tier, latest }: UsageLimitPanelProps) {
  const { t } = useTranslation('aiTools');
  const free = tier === 'free';
  return (
    <StatePanel
      icon="timer"
      tone="azulTint"
      title={free ? t('limit.freeTitle') : paidTitle}
      description={free ? t('limit.freeBody') : t('limit.paidBody')}
      className="max-w-[820px]"
    >
      {latest ? (
        <Link
          to="/ia/curriculo/resultado"
          className="flex min-h-16 w-full items-center gap-3.5 rounded-16 bg-sunken px-[18px] text-ink no-underline"
        >
          <span className="flex flex-1 flex-col">
            <span className="text-lab font-bold">{t('limit.lastAnalysis')}</span>
            <span className="text-sm text-muted">
              {t('limit.lastAnalysisDetail', { score: latest.score, count: latest.suggestions })}
            </span>
          </span>
          <Icon name="chevronRight" className="text-muted" />
        </Link>
      ) : null}
      {free ? (
        <Link to="/plano" className={buttonVariants()}>
          {t('limit.plan')}
        </Link>
      ) : null}
    </StatePanel>
  );
}
