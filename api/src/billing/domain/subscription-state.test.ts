import { isPaid } from './subscription-state';

const active = {
  endedAt: null,
  cancelAtPeriodEnd: true,
  renewsAt: new Date('2026-11-10T13:00:00Z'),
};

it('is paid until a cancelled subscription reaches its renewal instant', () => {
  expect(isPaid(active, new Date('2026-11-10T12:59:59Z'))).toBe(true);
  expect(isPaid(active, new Date('2026-11-10T13:00:00Z'))).toBe(false);
});

it('stays paid past an overdue renewal that was not cancelled', () => {
  expect(isPaid({ ...active, cancelAtPeriodEnd: false }, new Date('2026-12-01T00:00:00Z'))).toBe(
    true,
  );
});

it('is free without a subscription or after it ended', () => {
  expect(isPaid(null, new Date('2026-10-21T15:00:00Z'))).toBe(false);
  expect(
    isPaid(
      { ...active, cancelAtPeriodEnd: false, endedAt: new Date('2026-10-20T00:00:00Z') },
      new Date('2026-10-21T15:00:00Z'),
    ),
  ).toBe(false);
});
