import { billingKit } from '../../test/billing-setup';
import { Subscriptions } from './subscriptions';

const startedAt = new Date('2026-10-01T00:00:00Z');

async function setup() {
  const kit = billingKit();
  await kit.subscriptions.create(null, {
    id: 's1',
    userId: 'ana',
    method: 'card',
    cardLast4: '4242',
    priceCents: 1990,
    startedAt,
    renewsAt: new Date('2026-11-01T00:00:00Z'),
  });
  return { ...kit, helper: new Subscriptions(kit.subscriptions) };
}

it('ends the active subscription of the user', async () => {
  const kit = await setup();
  const at = new Date('2026-10-21T15:00:00Z');
  await kit.database.transaction((tx) => kit.helper.endActive(tx, 'ana', at));
  expect(kit.subscriptions.rows[0]?.endedAt).toEqual(at);
});

it('does nothing when the user has no active subscription', async () => {
  const kit = await setup();
  await kit.database.transaction((tx) => kit.helper.endActive(tx, 'bia', new Date()));
  expect(kit.subscriptions.rows[0]?.endedAt).toBeNull();
  expect(kit.subscriptions.calls).not.toContain('end');
});
