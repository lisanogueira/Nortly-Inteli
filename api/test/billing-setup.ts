import { PlanTiers } from '../src/billing/plan-tiers';
import { PlanUsage } from '../src/billing/plan-usage';
import { FakeAiUsageRepository } from './fakes/ai-usage-repository';
import { FakeClock } from './fakes/clock';
import { fakeDatabase } from './fakes/database';
import { FakePaymentGatewaySpy } from './fakes/payment-gateway';
import { FakeSubscriptionRepository } from './fakes/subscription-repository';

export function billingKit() {
  const subscriptions = new FakeSubscriptionRepository();
  const usages = new FakeAiUsageRepository();
  const gateway = new FakePaymentGatewaySpy();
  const env = { PLAN_PRICE_CENTS: 1990 };
  const clock = new FakeClock(new Date('2026-10-21T15:00:00Z'));
  const database = fakeDatabase();
  const planTiers = new PlanTiers(subscriptions, clock);
  const planUsage = new PlanUsage(subscriptions, usages);
  return { gateway, env, subscriptions, usages, clock, database, planTiers, planUsage };
}
