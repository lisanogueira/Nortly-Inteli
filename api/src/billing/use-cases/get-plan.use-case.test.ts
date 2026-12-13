import { billingKit } from '../../../test/billing-setup';
import { GetPlanUseCase } from './get-plan.use-case';

it('shows the free plan with the env price', async () => {
  const kit = billingKit();
  const useCase = new GetPlanUseCase(kit.database, kit.planUsage, kit.clock, {
    PLAN_PRICE_CENTS: 2990,
  });
  const view = await useCase.execute('u1');
  expect(view).toMatchObject({
    priceCents: 2990,
    subscription: { tier: 'free', status: 'none' },
    usage: { resume: { used: 0, limit: 1 } },
  });
});
