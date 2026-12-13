import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '../common/clock';
import type { Tx } from '../database/tx';
import { isPaid } from './domain/subscription-state';
import {
  SUBSCRIPTION_REPOSITORY,
  type SubscriptionRepository,
} from './interfaces/subscription.repository';

export type PlanTier = 'free' | 'paid';

@Injectable()
export class PlanTiers {
  constructor(
    @Inject(SUBSCRIPTION_REPOSITORY) private readonly subscriptions: SubscriptionRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async tierOf(tx: Tx, userId: string): Promise<PlanTier> {
    const subscription = await this.subscriptions.findActive(tx, userId);
    return isPaid(subscription, this.clock.now()) ? 'paid' : 'free';
  }
}
