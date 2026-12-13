import { formatCurrency } from '@/shared/lib/format';
import { CheckoutForm } from '../components/checkout-form';
import {
  CheckoutProcessing,
  CheckoutRefused,
  CheckoutSuccess,
} from '../components/checkout-status';
import type { CheckoutController } from '../hooks/use-checkout';
import type { PlanOverview } from '../interfaces/plan.interface';

export interface PaymentStepProps {
  plan: PlanOverview;
  checkout: CheckoutController;
}

export function PaymentStep({ plan, checkout }: PaymentStepProps) {
  if (checkout.step === 'processing') return <CheckoutProcessing />;
  if (checkout.step === 'success') return <CheckoutSuccess paidLimit={plan.limits.paid} />;
  if (checkout.step === 'refused') return <CheckoutRefused onRetry={checkout.retryCard} />;
  return (
    <CheckoutForm
      form={checkout.form}
      price={formatCurrency(plan.priceCents)}
      onSubmit={checkout.submit}
    />
  );
}
