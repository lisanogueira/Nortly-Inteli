import { Inject, Injectable } from '@nestjs/common';
import { ConflictError, PaymentRequiredError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { newId } from '../../common/ids';
import { addMonths } from '../../common/sao-paulo-time';
import { ENV, type Env } from '../../config/env';
import { DatabaseService } from '../../database/database.service';
import { planOverview, type PlanOverview } from '../domain/plan-overview';
import { isPaid } from '../domain/subscription-state';
import type { SubscribeBody } from '../dtos/plan.dto';
import { PAYMENT_GATEWAY, type PaymentGateway } from '../interfaces/payment-gateway';
import {
  SUBSCRIPTION_REPOSITORY,
  type SubscriptionRepository,
} from '../interfaces/subscription.repository';
import { PlanUsage } from '../plan-usage';

type PriceEnv = Pick<Env, 'PLAN_PRICE_CENTS'>;

@Injectable()
export class SubscribeUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(SUBSCRIPTION_REPOSITORY) private readonly subscriptions: SubscriptionRepository,
    @Inject(PlanUsage) private readonly planUsage: PlanUsage,
    @Inject(PAYMENT_GATEWAY) private readonly gateway: PaymentGateway,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(ENV) private readonly env: PriceEnv,
  ) {}

  execute(userId: string, body: SubscribeBody): Promise<PlanOverview> {
    const at = this.clock.now();
    return this.database.transaction(async (tx) => {
      await this.subscriptions.lockUser(tx, userId);
      const current = await this.subscriptions.findActive(tx, userId);
      if (isPaid(current, at)) {
        throw new ConflictError('already_subscribed', 'Already subscribed');
      }
      const priceCents = this.env.PLAN_PRICE_CENTS;
      const charge = await this.gateway.charge({
        userId,
        amountCents: priceCents,
        method: body.method,
        cardLast4: body.cardLast4,
        idempotencyKey: `subscribe:${userId}:${at.toISOString()}`,
      });
      if (charge.status === 'refused') {
        throw new PaymentRequiredError('payment_refused', 'Payment refused');
      }
      if (current) await this.subscriptions.end(tx, current.id, current.renewsAt);
      await this.subscriptions.create(tx, {
        id: newId(),
        userId,
        method: body.method,
        cardLast4: body.cardLast4,
        priceCents,
        startedAt: at,
        renewsAt: addMonths(at, 1),
      });
      return planOverview(await this.planUsage.snapshot(tx, userId, at), priceCents);
    });
  }
}
