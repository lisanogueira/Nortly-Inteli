import type { PlanTier } from '@/features/auth';

export type PaymentMethod = 'card' | 'pix';

export type SubscriptionStatus = 'none' | 'active' | 'canceling';

export interface AiUsageItem {
  used: number;
  limit: number;
}

export interface PlanSubscription {
  tier: PlanTier;
  status: SubscriptionStatus;
  renewsAt: string | null;
  method: PaymentMethod | null;
  cardLast4: string | null;
}

export interface PlanOverview {
  priceCents: number;
  refundDays: number;
  limits: Record<PlanTier, number>;
  subscription: PlanSubscription;
  usage: { resume: AiUsageItem; interview: AiUsageItem };
}

export interface SubscribeInput {
  method: PaymentMethod;
  cardLast4: string | null;
}

export interface CheckoutFormValues {
  cardNumber: string;
  expiry: string;
  cvc: string;
}
