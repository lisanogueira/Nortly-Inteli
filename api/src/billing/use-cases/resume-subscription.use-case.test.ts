import { billingKit } from '../../../test/billing-setup';
import { ResumeSubscriptionUseCase } from './resume-subscription.use-case';

function build() {
  const kit = billingKit();
  kit.subscriptions.rows.push({
    id: 's1',
    userId: 'u1',
    method: 'card',
    cardLast4: '4242',
    priceCents: 1990,
    startedAt: new Date('2026-10-01T15:00:00Z'),
    renewsAt: new Date('2026-11-01T15:00:00Z'),
    cancelAtPeriodEnd: true,
    endedAt: null,
  });
  const useCase = new ResumeSubscriptionUseCase(
    kit.database,
    kit.subscriptions,
    kit.planUsage,
    kit.clock,
    kit.env,
  );
  return { ...kit, useCase };
}

it('undoes the scheduled cancel', async () => {
  const { useCase } = build();
  const view = await useCase.execute('u1', { cancelAtPeriodEnd: false });
  expect(view.subscription.status).toBe('active');
});

it('rejects without a paid subscription', async () => {
  const { useCase } = build();
  await expect(useCase.execute('nobody', { cancelAtPeriodEnd: false })).rejects.toMatchObject({
    code: 'not_subscribed',
  });
});
