import { Module } from '@nestjs/common';
import { CLOCK, systemClock } from '../common/clock';
import { PlanController } from './controllers/plan.controller';
import { AI_USAGE_REPOSITORY } from './interfaces/ai-usage.repository';
import { PAYMENT_GATEWAY } from './interfaces/payment-gateway';
import { SUBSCRIPTION_REPOSITORY } from './interfaces/subscription.repository';
import { PlanTiers } from './plan-tiers';
import { PlanUsage } from './plan-usage';
import { PrismaAiUsageRepository } from './repositories/prisma-ai-usage.repository';
import { PrismaSubscriptionRepository } from './repositories/prisma-subscription.repository';
import { FakePaymentGateway } from './services/fake-payment-gateway';
import { Subscriptions } from './subscriptions';
import { CancelSubscriptionUseCase } from './use-cases/cancel-subscription.use-case';
import { GetPlanUseCase } from './use-cases/get-plan.use-case';
import { RenewSubscriptionsUseCase } from './use-cases/renew-subscriptions.use-case';
import { ResumeSubscriptionUseCase } from './use-cases/resume-subscription.use-case';
import { SubscribeUseCase } from './use-cases/subscribe.use-case';

@Module({
  controllers: [PlanController],
  providers: [
    { provide: SUBSCRIPTION_REPOSITORY, useClass: PrismaSubscriptionRepository },
    { provide: AI_USAGE_REPOSITORY, useClass: PrismaAiUsageRepository },
    { provide: CLOCK, useValue: systemClock },
    PlanTiers,
    Subscriptions,
    { provide: PAYMENT_GATEWAY, useClass: FakePaymentGateway },
    PlanUsage,
    GetPlanUseCase,
    SubscribeUseCase,
    CancelSubscriptionUseCase,
    ResumeSubscriptionUseCase,
    RenewSubscriptionsUseCase,
  ],
  exports: [
    PlanTiers,
    Subscriptions,
    PlanUsage,
    RenewSubscriptionsUseCase,
    SUBSCRIPTION_REPOSITORY,
    AI_USAGE_REPOSITORY,
  ],
})
export class BillingModule {}
