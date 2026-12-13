import { billingKit } from '../../../test/billing-setup';
import { CancelSubscriptionUseCase } from './cancel-subscription.use-case';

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
    cancelAtPeriodEnd: false,
    endedAt: null,
  });
  const useCase = new CancelSubscriptionUseCase(
    kit.database,
    kit.subscriptions,
    kit.planUsage,
    kit.clock,
    kit.env,
  );
  return { ...kit, useCase };
}

it('marks the cancel for the period end and keeps the subscription open', async () => {
  const { useCase, subscriptions } = build();
  const view = await useCase.execute('u1');
  expect(view.subscription.status).toBe('canceling');
  expect(subscriptions.rows[0]?.endedAt).toBeNull();
});

it('rejects without a paid subscription', async () => {
  const { useCase } = build();
  await expect(useCase.execute('nobody')).rejects.toMatchObject({ code: 'not_subscribed' });
});
