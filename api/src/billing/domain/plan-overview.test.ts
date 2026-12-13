import { planOverview, type OverviewSnapshot } from './plan-overview';

const renewsAt = new Date('2026-11-21T15:00:00Z');

const paidSubscription = {
  method: 'card',
  cardLast4: '4242',
  renewsAt,
  cancelAtPeriodEnd: true,
} as const;

const paid: OverviewSnapshot = {
  tier: 'paid',
  limit: 10,
  used: { resume: 12, interview: 3 },
  subscription: paidSubscription,
};

it('reports a paid subscription that cancels at the period end', () => {
  expect(planOverview(paid, 1990)).toEqual({
    priceCents: 1990,
    refundDays: 7,
    limits: { free: 1, paid: 10 },
    subscription: {
      tier: 'paid',
      status: 'canceling',
      renewsAt: renewsAt.toISOString(),
      method: 'card',
      cardLast4: '4242',
    },
    usage: { resume: { used: 10, limit: 10 }, interview: { used: 3, limit: 10 } },
  });
});

it('reports active when the cancel is not scheduled', () => {
  const view = planOverview(
    { ...paid, subscription: { ...paidSubscription, cancelAtPeriodEnd: false } },
    1990,
  );
  expect(view.subscription.status).toBe('active');
});

it('hides subscription details when the tier is free even with a lapsed row', () => {
  const view = planOverview({ ...paid, tier: 'free', limit: 1 }, 2990);
  expect(view.priceCents).toBe(2990);
  expect(view.subscription).toEqual({
    tier: 'free',
    status: 'none',
    renewsAt: null,
    method: null,
    cardLast4: null,
  });
  expect(view.usage.resume).toEqual({ used: 1, limit: 1 });
});
