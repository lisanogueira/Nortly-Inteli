import { useTranslation } from 'react-i18next';
import { formatCurrency } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import type { PlanOverview } from '../interfaces/plan.interface';

export interface SubscriptionActionsProps {
  plan: PlanOverview;
  renewsOn: string;
  onManage: () => void;
  onCancel: () => void;
}

export function SubscriptionActions({
  plan,
  renewsOn,
  onManage,
  onCancel,
}: SubscriptionActionsProps) {
  const { t } = useTranslation('plan');
  const canceling = plan.subscription.status === 'canceling';
  return (
    <>
      <p className="text-lead">
        {canceling
          ? t('subscription.endsAt', { date: renewsOn })
          : t('subscription.nextCharge', {
              date: renewsOn,
              price: formatCurrency(plan.priceCents),
            })}
      </p>
      <div className="flex flex-wrap gap-3">
        <Button variant="white" onClick={onManage}>
          {t('subscription.manage')}
        </Button>
        {canceling ? null : (
          <Button variant="dangerSoft" onClick={onCancel}>
            {t('subscription.cancel')}
          </Button>
        )}
      </div>
    </>
  );
}
