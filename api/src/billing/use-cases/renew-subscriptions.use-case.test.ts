import { billingKit } from '../../../test/billing-setup';
import { RenewSubscriptionsUseCase } from './renew-subscriptions.use-case';

const startedAt = new Date('2026-09-21T15:00:00Z');

function build(overrides: { cancelAtPeriodEnd?: boolean } = {}) {
  const kit = billingKit();
  kit.subscriptions.rows.push({
    id: 's1',
    userId: 'u1',
    method: 'card',
    cardLast4: '4242',
    priceCents: 1990,
    startedAt,
    renewsAt: new Date('2026-10-21T15:00:00Z'),
    cancelAtPeriodEnd: overrides.cancelAtPeriodEnd ?? false,
    endedAt: null,
  });
  const useCase = new RenewSubscriptionsUseCase(kit.database, kit.subscriptions, kit.gateway);
  return { ...kit, useCase };
}

it('renews a due subscription once and charges with the renewal key', async () => {
  const { useCase, subscriptions, gateway, clock } = build();
  expect(await useCase.execute(clock.now())).toEqual({ renewed: 1, ended: 0 });
  expect(subscriptions.rows[0]?.renewsAt.toISOString()).toBe('2026-11-21T15:00:00.000Z');
  expect(gateway.charges[0]).toMatchObject({
    amountCents: 1990,
    idempotencyKey: 'renew:u1:2026-10-21T15:00:00.000Z',
  });
  expect(await useCase.execute(clock.now())).toEqual({ renewed: 0, ended: 0 });
  expect(gateway.charges).toHaveLength(1);
});

it('renews one period per call when several are overdue', async () => {
  const { useCase, subscriptions } = build();
  const late = new Date('2026-12-01T12:00:00Z');
  expect(await useCase.execute(late)).toEqual({ renewed: 1, ended: 0 });
  expect(subscriptions.rows[0]?.renewsAt.toISOString()).toBe('2026-11-21T15:00:00.000Z');
  expect(await useCase.execute(late)).toEqual({ renewed: 1, ended: 0 });
  expect(subscriptions.rows[0]?.renewsAt.toISOString()).toBe('2026-12-21T15:00:00.000Z');
  expect(await useCase.execute(late)).toEqual({ renewed: 0, ended: 0 });
});

it('ends a cancelled subscription at its renewal instant without charging', async () => {
  const { useCase, subscriptions, gateway, clock } = build({ cancelAtPeriodEnd: true });
  expect(await useCase.execute(clock.now())).toEqual({ renewed: 0, ended: 1 });
  expect(subscriptions.rows[0]?.endedAt).toEqual(new Date('2026-10-21T15:00:00Z'));
  expect(gateway.charges).toEqual([]);
});

it('ends the subscription at the run instant when the charge is refused', async () => {
  const { useCase, subscriptions, gateway } = build();
  gateway.refusing = true;
  const at = new Date('2026-10-21T15:05:00Z');
  expect(await useCase.execute(at)).toEqual({ renewed: 0, ended: 1 });
  expect(subscriptions.rows[0]?.endedAt).toEqual(at);
});
