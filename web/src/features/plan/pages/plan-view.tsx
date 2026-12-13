import { CancelDialog } from '../components/cancel-dialog';
import { AiUsageCards } from '../components/ai-usage-cards';
import { FreeTierCard } from '../components/free-tier-card';
import { InfoCards } from '../components/info-cards';
import { ManageDialog } from '../components/manage-dialog';
import { PaidTierCard, SubscribeLink } from '../components/paid-tier-card';
import { SubscriptionActions } from '../components/subscription-actions';
import { usePlanView } from '../hooks/use-plan-view';
import type { PlanOverview } from '../interfaces/plan.interface';

export interface PlanViewProps {
  plan: PlanOverview;
}

export function PlanView({ plan }: PlanViewProps) {
  const { actions, renewsOn } = usePlanView(plan);
  const paid = plan.subscription.tier === 'paid';
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-stretch gap-5 md:flex-row">
        <FreeTierCard current={!paid} freeLimit={plan.limits.free} />
        <PaidTierCard
          priceCents={plan.priceCents}
          paidLimit={plan.limits.paid}
          current={paid}
          actions={
            paid ? (
              <SubscriptionActions
                plan={plan}
                renewsOn={renewsOn}
                onManage={actions.openManage}
                onCancel={actions.openCancel}
              />
            ) : (
              <SubscribeLink />
            )
          }
        />
      </div>
      {paid ? <AiUsageCards usage={plan.usage} /> : null}
      <InfoCards refundDays={plan.refundDays} />
      <ManageDialog
        open={actions.dialog === 'manage'}
        plan={plan}
        renewsOn={renewsOn}
        resuming={actions.resuming}
        onResume={actions.resumeRenewal}
        onClose={actions.closeDialog}
      />
      <CancelDialog
        open={actions.dialog === 'cancel'}
        endsOn={renewsOn}
        canceling={actions.canceling}
        onConfirm={actions.confirmCancel}
        onClose={actions.closeDialog}
      />
    </div>
  );
}
