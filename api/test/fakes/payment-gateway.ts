import type { ChargeResult, PaymentGateway } from '../../src/billing/interfaces/payment-gateway';

export interface ChargeCall {
  userId: string;
  amountCents: number;
  idempotencyKey: string;
}

export class FakePaymentGatewaySpy implements PaymentGateway {
  readonly charges: ChargeCall[] = [];
  refusing = false;

  charge(input: ChargeCall): Promise<ChargeResult> {
    this.charges.push(input);
    return Promise.resolve(
      this.refusing ? { status: 'refused' } : { status: 'approved', chargeId: 'charge-1' },
    );
  }
}
