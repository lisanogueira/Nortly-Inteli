import { Inject, Injectable } from '@nestjs/common';
import type { Tx } from '../database/tx';
import {
  SUBSCRIPTION_REPOSITORY,
  type SubscriptionRepository,
} from './interfaces/subscription.repository';

@Injectable()
export class Subscriptions {
  constructor(
    @Inject(SUBSCRIPTION_REPOSITORY) private readonly subscriptions: SubscriptionRepository,
  ) {}

  async endActive(tx: Tx, userId: string, at: Date): Promise<void> {
    await this.subscriptions.lockUser(tx, userId);
    const active = await this.subscriptions.findActive(tx, userId);
    if (active) await this.subscriptions.end(tx, active.id, at);
  }
}
