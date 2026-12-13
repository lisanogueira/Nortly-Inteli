import { Inject, Injectable } from '@nestjs/common';
import { addMonths } from '../../common/sao-paulo-time';
import { DatabaseService } from '../../database/database.service';
import type { Tx } from '../../database/tx';
import { anniversaryIndex } from '../domain/usage-period';
import { PAYMENT_GATEWAY, type PaymentGateway } from '../interfaces/payment-gateway';
import {
  SUBSCRIPTION_REPOSITORY,
  type SubscriptionRecord,
  type SubscriptionRepository,
} from '../interfaces/subscription.repository';

export interface RenewalSummary {
  renewed: number;
  ended: number;
}

type Outcome = 'renewed' | 'ended' | 'skipped';

@Injectable()
export class RenewSubscriptionsUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(SUBSCRIPTION_REPOSITORY) private readonly subscriptions: SubscriptionRepository,
    @Inject(PAYMENT_GATEWAY) private readonly gateway: PaymentGateway,
  ) {}

  async execute(at: Date): Promise<RenewalSummary> {
    const due = await this.database.transaction((tx) => this.subscriptions.listDue(tx, at));
    const summary = { renewed: 0, ended: 0 };
    for (const candidate of due) {
      const outcome = await this.database.transaction((tx) => this.settle(tx, candidate, at));
      if (outcome !== 'skipped') summary[outcome] += 1;
    }
    return summary;
  }

  private async settle(tx: Tx, candidate: SubscriptionRecord, at: Date): Promise<Outcome> {
    await this.subscriptions.lockUser(tx, candidate.userId);
    const current = await this.subscriptions.findActive(tx, candidate.userId);
    if (current?.id !== candidate.id) return 'skipped';
    if (current.renewsAt.getTime() !== candidate.renewsAt.getTime()) return 'skipped';
    if (current.cancelAtPeriodEnd) {
      await this.subscriptions.end(tx, current.id, current.renewsAt);
      return 'ended';
    }
    const charge = await this.gateway.charge({
      userId: current.userId,
      amountCents: current.priceCents,
      method: current.method,
      cardLast4: current.cardLast4,
      idempotencyKey: `renew:${current.userId}:${current.renewsAt.toISOString()}`,
    });
    if (charge.status === 'refused') {
      await this.subscriptions.end(tx, current.id, at);
      return 'ended';
    }
    const period = anniversaryIndex(current.renewsAt, current.startedAt);
    const next = addMonths(current.startedAt, period + 1);
    const moved = await this.subscriptions.renew(tx, current.id, current.renewsAt, next);
    return moved ? 'renewed' : 'skipped';
  }
}
