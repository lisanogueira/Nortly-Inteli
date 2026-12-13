import { billingKit } from '../../../test/billing-setup';
import { SubscribeUseCase } from './subscribe.use-case';

function build() {
  const kit = billingKit();
  const useCase = new SubscribeUseCase(
    kit.database,
    kit.subscriptions,
    kit.planUsage,
    kit.gateway,
    kit.clock,
    kit.env,
  );
  return { ...kit, useCase };
}

it('creates a subscription renewing one month later and charges the env price', async () => {
  const { useCase, subscriptions, gateway, clock } = build();
  const view = await useCase.execute('u1', { method: 'card', cardLast4: '4242' });
  expect(view.subscription).toMatchObject({ tier: 'paid', status: 'active', cardLast4: '4242' });
  expect(subscriptions.rows[0]).toMatchObject({ startedAt: clock.now(), priceCents: 1990 });
  expect(subscriptions.rows[0]?.renewsAt.toISOString()).toBe('2026-11-21T15:00:00.000Z');
  expect(gateway.charges[0]).toMatchObject({
    amountCents: 1990,
    idempotencyKey: `subscribe:u1:${clock.now().toISOString()}`,
  });
});

it('saves nothing when the payment is refused', async () => {
  const { useCase, subscriptions, gateway } = build();
  gateway.refusing = true;
  await expect(useCase.execute('u1', { method: 'card', cardLast4: '0002' })).rejects.toMatchObject({
    status: 402,
    code: 'payment_refused',
  });
  expect(subscriptions.rows).toEqual([]);
});

it('refuses a second subscription without charging', async () => {
  const { useCase, gateway } = build();
  await useCase.execute('u1', { method: 'pix', cardLast4: null });
  gateway.charges.length = 0;
  await expect(useCase.execute('u1', { method: 'pix', cardLast4: null })).rejects.toMatchObject({
    code: 'already_subscribed',
  });
  expect(gateway.charges).toEqual([]);
});

it('replaces a cancelled subscription that already lapsed', async () => {
  const { useCase, subscriptions, clock } = build();
  subscriptions.rows.push({
    id: 'old',
    userId: 'u1',
    method: 'card',
    cardLast4: '4242',
    priceCents: 1990,
    startedAt: new Date('2026-09-01T00:00:00Z'),
    renewsAt: new Date('2026-10-01T00:00:00Z'),
    cancelAtPeriodEnd: true,
    endedAt: null,
  });
  await useCase.execute('u1', { method: 'card', cardLast4: '4242' });
  expect(subscriptions.rows[0]?.endedAt).toEqual(new Date('2026-10-01T00:00:00Z'));
  expect(subscriptions.rows[1]?.startedAt).toEqual(clock.now());
});
