import { useTranslation } from 'react-i18next';
import { formatCurrency } from '@/shared/lib/format';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';
import type { PlanOverview } from '../interfaces/plan.interface';

export interface PaymentSummaryProps {
  plan: PlanOverview;
}

export function PaymentSummary({ plan }: PaymentSummaryProps) {
  const { t } = useTranslation('plan');
  const perMonth = t('payment.summary.perMonth', { count: plan.limits.paid });
  const rows = [
    { key: 'resumes', label: t('payment.summary.resumes'), value: perMonth },
    {
      key: 'interviews',
      label: t('payment.summary.interviews'),
      value: t('payment.summary.comingSoon'),
    },
  ];
  return (
    <Card className="min-w-0 flex-1">
      <Chip tone="violet" className="self-start">
        {t('payment.summary.chip')}
      </Chip>
      <h2 className="text-t2 font-extrabold">{t('payment.summary.title')}</h2>
      <div className="flex items-baseline gap-2">
        <span className="font-display text-hero font-extrabold">
          {formatCurrency(plan.priceCents)}
        </span>
        <span className="text-sm text-muted">{t('payment.summary.suffix')}</span>
      </div>
      <div className="flex flex-col">
        {rows.map((row) => (
          <div
            key={row.key}
            className="flex min-h-16 items-center gap-3.5 border-t border-solid border-line first:border-t-0"
          >
            <span className="flex-1 text-lab font-bold">{row.label}</span>
            <span className="font-mono text-mono">{row.value}</span>
          </div>
        ))}
      </div>
      <p className="text-sm text-muted">{t('payment.summary.terms', { days: plan.refundDays })}</p>
    </Card>
  );
}
