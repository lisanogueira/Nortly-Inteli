import { useQuery } from '@tanstack/react-query';
import type { PlanOverview } from '../interfaces/plan.interface';
import { planQueryOptions } from '../services/plan.queries';
import { useCheckout, type CheckoutController } from './use-checkout';

export type PaymentPageState =
  | { status: 'loading' }
  | { status: 'error'; retry: () => void }
  | { status: 'success'; plan: PlanOverview; checkout: CheckoutController };

export function usePaymentPage(): PaymentPageState {
  const query = useQuery(planQueryOptions());
  const checkout = useCheckout();
  if (query.isPending) return { status: 'loading' };
  if (query.isError) {
    return {
      status: 'error',
      retry: () => {
        void query.refetch();
      },
    };
  }
  return { status: 'success', plan: query.data, checkout };
}
