import { Inject, Injectable } from '@nestjs/common';
import { ConflictError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { ENV, type Env } from '../../config/env';
import { DatabaseService } from '../../database/database.service';
import { planOverview, type PlanOverview } from '../domain/plan-overview';
import { isPaid } from '../domain/subscription-state';
import type { ResumeBody } from '../dtos/plan.dto';
import {
  SUBSCRIPTION_REPOSITORY,
  type SubscriptionRepository,
} from '../interfaces/subscription.repository';
import { PlanUsage } from '../plan-usage';

type PriceEnv = Pick<Env, 'PLAN_PRICE_CENTS'>;

@Injectable()
export class ResumeSubscriptionUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(SUBSCRIPTION_REPOSITORY) private readonly subscriptions: SubscriptionRepository,
    @Inject(PlanUsage) private readonly planUsage: PlanUsage,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(ENV) private readonly env: PriceEnv,
  ) {}

  execute(userId: string, body: ResumeBody): Promise<PlanOverview> {
    const at = this.clock.now();
    return this.database.transaction(async (tx) => {
      await this.subscriptions.lockUser(tx, userId);
      const current = await this.subscriptions.findActive(tx, userId);
      if (!current || !isPaid(current, at)) {
        throw new ConflictError('not_subscribed', 'No active subscription');
      }
      await this.subscriptions.setCancelAtPeriodEnd(tx, current.id, body.cancelAtPeriodEnd);
      return planOverview(await this.planUsage.snapshot(tx, userId, at), this.env.PLAN_PRICE_CENTS);
    });
  }
}
