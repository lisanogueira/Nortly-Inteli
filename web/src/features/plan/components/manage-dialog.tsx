import { useTranslation } from 'react-i18next';
import { formatCurrency } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import type { PlanOverview } from '../interfaces/plan.interface';

export interface ManageDialogProps {
  open: boolean;
  plan: PlanOverview;
  renewsOn: string;
  resuming: boolean;
  onResume: () => void;
  onClose: () => void;
}

export function ManageDialog({
  open,
  plan,
  renewsOn,
  resuming,
  onResume,
  onClose,
}: ManageDialogProps) {
  const { t } = useTranslation('plan');
  const { subscription } = plan;
  const canceling = subscription.status === 'canceling';
  const methodLabel =
    subscription.method === 'pix'
      ? t('manage.pix')
      : subscription.cardLast4
        ? t('manage.card', { last4: subscription.cardLast4 })
        : t('manage.cardUnknown');
  const rows = [
    { key: 'method', label: t('manage.method'), value: methodLabel },
    { key: 'price', label: t('manage.price'), value: formatCurrency(plan.priceCents) },
    {
      key: 'renews',
      label: t('manage.renews'),
      value: canceling
        ? t('manage.endsOn', { date: renewsOn })
        : t('manage.renewsOn', { date: renewsOn }),
    },
  ];
  return (
    <Dialog open={open} title={t('manage.title')} onClose={onClose}>
      <dl className="flex flex-col">
        {rows.map((row) => (
          <div
            key={row.key}
            className="flex min-h-14 items-center justify-between gap-4 border-b border-solid border-line"
          >
            <dt className="text-sm text-muted">{row.label}</dt>
            <dd className="text-right text-lab font-bold">{row.value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-sm text-muted">{t('manage.refund', { days: plan.refundDays })}</p>
      {canceling ? (
        <Button block loading={resuming} onClick={onResume}>
          {t('manage.resume')}
        </Button>
      ) : null}
      <Button variant="secondary" block onClick={onClose}>
        {t('manage.close')}
      </Button>
    </Dialog>
  );
}
