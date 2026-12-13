import { billingKit } from '../../test/billing-setup';
import type { SubscriptionRecord } from './interfaces/subscription.repository';

function subscription(overrides: Partial<SubscriptionRecord> = {}): SubscriptionRecord {
  return {
    id: 's1',
    userId: 'u1',
    method: 'card',
    cardLast4: '4242',
    priceCents: 1990,
    startedAt: new Date('2026-10-10T13:00:00Z'),
    renewsAt: new Date('2026-11-10T13:00:00Z'),
    cancelAtPeriodEnd: false,
    endedAt: null,
    ...overrides,
  };
}

function usage(tool: 'resume' | 'interview', occurredAt: string, userId = 'u1') {
  return { id: `${tool}-${occurredAt}`, userId, tool, occurredAt: new Date(occurredAt) };
}

it('blocks a tool that used up the free month and lets the other one through', async () => {
  const { usages, database, planUsage } = billingKit();
  usages.rows.push(usage('resume', '2026-10-05T15:00:00Z'));
  const at = new Date('2026-10-21T15:00:00Z');
  await expect(
    database.transaction((tx) => planUsage.ensureAvailable(tx, 'u1', 'resume', at)),
  ).rejects.toMatchObject({ code: 'ai_limit_reached', status: 403 });
  await expect(
    database.transaction((tx) => planUsage.ensureAvailable(tx, 'u1', 'interview', at)),
  ).resolves.toBeUndefined();
});

it('ignores last month on the free plan', async () => {
  const { usages, database, planUsage } = billingKit();
  usages.rows.push(usage('resume', '2026-10-01T02:59:00Z'));
  const snapshot = await database.transaction((tx) =>
    planUsage.snapshot(tx, 'u1', new Date('2026-10-21T15:00:00Z')),
  );
  expect(snapshot).toMatchObject({
    tier: 'free',
    limit: 1,
    used: { resume: 0, interview: 0 },
    subscription: null,
    period: {
      start: new Date('2026-10-01T03:00:00Z'),
      end: new Date('2026-11-01T03:00:00Z'),
    },
  });
});

it('opens a fresh paid period when subscribing mid month', async () => {
  const { subscriptions, usages, database, planUsage } = billingKit();
  usages.rows.push(usage('resume', '2026-10-05T15:00:00Z'));
  subscriptions.rows.push(subscription());
  const snapshot = await database.transaction((tx) =>
    planUsage.snapshot(tx, 'u1', new Date('2026-10-12T15:00:00Z')),
  );
  expect(snapshot).toMatchObject({
    tier: 'paid',
    limit: 10,
    used: { resume: 0 },
    period: {
      start: new Date('2026-10-10T13:00:00Z'),
      end: new Date('2026-11-10T13:00:00Z'),
    },
    subscription: { id: 's1' },
  });
});

it('falls back to the free month with its usages once a cancellation is due', async () => {
  const { subscriptions, usages, database, planUsage } = billingKit();
  subscriptions.rows.push(
    subscription({
      startedAt: new Date('2026-09-09T13:00:00Z'),
      renewsAt: new Date('2026-10-09T13:00:00Z'),
      cancelAtPeriodEnd: true,
    }),
  );
  usages.rows.push(usage('resume', '2026-10-03T15:00:00Z'));
  const snapshot = await database.transaction((tx) =>
    planUsage.snapshot(tx, 'u1', new Date('2026-10-09T13:01:00Z')),
  );
  expect(snapshot).toMatchObject({ tier: 'free', limit: 1, used: { resume: 1 } });
});

it('locks the quota before counting and records the usage', async () => {
  const { usages, database, planUsage } = billingKit();
  const at = new Date('2026-10-21T15:00:00Z');
  await database.transaction((tx) => planUsage.consume(tx, 'u1', 'resume', at));
  expect(usages.calls).toEqual(['lockQuota', 'countBetween', 'record']);
  expect(usages.rows).toHaveLength(1);
  expect(usages.rows[0]).toMatchObject({ userId: 'u1', tool: 'resume', occurredAt: at });
  expect(usages.rows[0]?.id).toMatch(/^[0-9a-z]{26}$/);
});

it('refuses to consume past the limit without recording', async () => {
  const { usages, database, planUsage } = billingKit();
  usages.rows.push(usage('interview', '2026-10-02T15:00:00Z'));
  await expect(
    database.transaction((tx) =>
      planUsage.consume(tx, 'u1', 'interview', new Date('2026-10-21T15:00:00Z')),
    ),
  ).rejects.toMatchObject({ code: 'ai_limit_reached' });
  expect(usages.rows).toHaveLength(1);
  expect(usages.calls).toEqual(['lockQuota', 'countBetween']);
});

it('reports which tools were ever used', async () => {
  const { usages, database, planUsage } = billingKit();
  usages.rows.push(usage('interview', '2025-01-02T15:00:00Z'));
  usages.rows.push(usage('resume', '2026-10-02T15:00:00Z', 'u2'));
  await expect(database.transaction((tx) => planUsage.usedTools(tx, 'u1'))).resolves.toEqual({
    resume: false,
    interview: true,
  });
});
