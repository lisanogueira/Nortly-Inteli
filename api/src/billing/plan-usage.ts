import { Inject, Injectable } from '@nestjs/common';
import { ForbiddenError } from '../common/app-error';
import { newId } from '../common/ids';
import { productRules } from '../config/product-rules';
import type { Tx } from '../database/tx';
import { isPaid } from './domain/subscription-state';
import { usagePeriod, type UsagePeriod } from './domain/usage-period';
import {
  AI_USAGE_REPOSITORY,
  type AiTool,
  type AiUsageRepository,
} from './interfaces/ai-usage.repository';
import {
  SUBSCRIPTION_REPOSITORY,
  type SubscriptionRecord,
  type SubscriptionRepository,
} from './interfaces/subscription.repository';
import type { PlanTier } from './plan-tiers';

export interface PlanSnapshot {
  tier: PlanTier;
  limit: number;
  period: UsagePeriod;
  used: Record<AiTool, number>;
  subscription: SubscriptionRecord | null;
}

function assertAvailable(snapshot: PlanSnapshot, tool: AiTool): void {
  if (snapshot.used[tool] >= snapshot.limit) {
    throw new ForbiddenError('ai_limit_reached', 'Monthly AI limit reached');
  }
}

@Injectable()
export class PlanUsage {
  constructor(
    @Inject(SUBSCRIPTION_REPOSITORY) private readonly subscriptions: SubscriptionRepository,
    @Inject(AI_USAGE_REPOSITORY) private readonly usages: AiUsageRepository,
  ) {}

  async snapshot(tx: Tx, userId: string, at: Date): Promise<PlanSnapshot> {
    const subscription = await this.subscriptions.findActive(tx, userId);
    const paid = isPaid(subscription, at);
    const period = usagePeriod(at, paid && subscription ? subscription.startedAt : null);
    const used = await this.usages.countBetween(tx, userId, period.start, period.end);
    return {
      tier: paid ? 'paid' : 'free',
      limit: paid ? productRules.aiPaidMonthlyLimit : productRules.aiFreeMonthlyLimit,
      period,
      used,
      subscription,
    };
  }

  async ensureAvailable(tx: Tx, userId: string, tool: AiTool, at: Date): Promise<void> {
    assertAvailable(await this.snapshot(tx, userId, at), tool);
  }

  async consume(tx: Tx, userId: string, tool: AiTool, at: Date): Promise<void> {
    await this.usages.lockQuota(tx, userId);
    assertAvailable(await this.snapshot(tx, userId, at), tool);
    await this.usages.record(tx, { id: newId(), userId, tool, occurredAt: at });
  }

  usedTools(tx: Tx, userId: string): Promise<Record<AiTool, boolean>> {
    return this.usages.usedTools(tx, userId);
  }
}
