import type { PlanOverview } from '../interfaces/plan.interface';
import { useLongDate } from './use-long-date';
import { useSubscriptionActions } from './use-subscription-actions';

export function usePlanView(plan: PlanOverview) {
  const actions = useSubscriptionActions();
  const longDate = useLongDate();
  return { actions, renewsOn: longDate(plan.subscription.renewsAt) };
}
