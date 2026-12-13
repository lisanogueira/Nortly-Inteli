import { Injectable } from '@nestjs/common';
import type { ChargeResult, PaymentGateway } from '../interfaces/payment-gateway';

const refusedCardLast4 = '0002';

@Injectable()
export class FakePaymentGateway implements PaymentGateway {
  charge(input: Parameters<PaymentGateway['charge']>[0]): Promise<ChargeResult> {
    if (input.cardLast4 === refusedCardLast4) return Promise.resolve({ status: 'refused' });
    return Promise.resolve({ status: 'approved', chargeId: `fake:${input.idempotencyKey}` });
  }
}
