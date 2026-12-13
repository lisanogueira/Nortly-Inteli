import type { SubscriptionMethod } from './subscription.repository';

export type ChargeResult = { status: 'approved'; chargeId: string } | { status: 'refused' };

export interface PaymentGateway {
  charge(input: {
    userId: string;
    amountCents: number;
    method: SubscriptionMethod;
    cardLast4: string | null;
    idempotencyKey: string;
  }): Promise<ChargeResult>;
}

export const PAYMENT_GATEWAY = Symbol('PAYMENT_GATEWAY');
