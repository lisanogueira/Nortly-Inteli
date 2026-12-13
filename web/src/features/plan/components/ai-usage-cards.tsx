import { useTranslation } from 'react-i18next';
import { Card } from '@/shared/ui/card';
import { ProgressBar } from '@/shared/ui/progress-bar';
import type { AiUsageItem, PlanOverview } from '../interfaces/plan.interface';

interface UsageCardProps {
  title: string;
  usage: AiUsageItem;
}

function UsageCard({ title, usage }: UsageCardProps) {
  const { t } = useTranslation('plan');
  const remaining = Math.max(0, usage.limit - usage.used);
  const percent = usage.limit > 0 ? (usage.used / usage.limit) * 100 : 0;
  return (
    <Card padding="sm" className="gap-3">
      <div className="flex items-center justify-between gap-3">
        <span className="text-lab font-bold">{title}</span>
        <span className="font-mono text-mono text-muted">
          {t('usage.used', { used: usage.used, limit: usage.limit })}
        </span>
      </div>
      <ProgressBar value={percent} tone="azul" label={title} />
      <span className="text-sm text-muted">
        {remaining === 0 ? t('usage.exhausted') : t('usage.available', { count: remaining })}
      </span>
    </Card>
  );
}

export interface AiUsageCardsProps {
  usage: PlanOverview['usage'];
}

export function AiUsageCards({ usage }: AiUsageCardsProps) {
  const { t } = useTranslation('plan');
  return (
    <section className="flex flex-col gap-5" aria-labelledby="ai-usage-title">
      <h2 id="ai-usage-title" className="text-t3 font-extrabold">
        {t('usage.title')}
      </h2>
      <UsageCard title={t('usage.resume')} usage={usage.resume} />
    </section>
  );
}
