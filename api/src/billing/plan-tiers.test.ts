import { billingKit } from '../../test/billing-setup';

const subscription = {
  id: 's1',
  userId: 'u1',
  method: 'card' as const,
  cardLast4: '4242',
  priceCents: 1990,
  startedAt: new Date('2026-10-10T13:00:00Z'),
  renewsAt: new Date('2026-11-10T13:00:00Z'),
  cancelAtPeriodEnd: true,
  endedAt: null,
};

it('is free without an active subscription', async () => {
  const { database, planTiers } = billingKit();
  await expect(database.transaction((tx) => planTiers.tierOf(tx, 'u1'))).resolves.toBe('free');
});

it('is paid until a cancelled subscription reaches its renewal on the clock', async () => {
  const { subscriptions, clock, database, planTiers } = billingKit();
  subscriptions.rows.push({ ...subscription });
  await expect(database.transaction((tx) => planTiers.tierOf(tx, 'u1'))).resolves.toBe('paid');
  clock.advance(subscription.renewsAt.getTime() - clock.now().getTime());
  await expect(database.transaction((tx) => planTiers.tierOf(tx, 'u1'))).resolves.toBe('free');
});
