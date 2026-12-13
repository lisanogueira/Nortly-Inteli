import { usagePeriod } from './usage-period';

it('is the Sao Paulo calendar month on the free plan', () => {
  expect(usagePeriod(new Date('2026-10-21T15:00:00Z'), null)).toEqual({
    start: new Date('2026-10-01T03:00:00Z'),
    end: new Date('2026-11-01T03:00:00Z'),
  });
});

it('runs from the subscription anniversary on the paid plan', () => {
  const since = new Date('2026-09-10T13:00:00Z');
  expect(usagePeriod(new Date('2026-10-21T15:00:00Z'), since)).toEqual({
    start: new Date('2026-10-10T13:00:00Z'),
    end: new Date('2026-11-10T13:00:00Z'),
  });
  expect(usagePeriod(since, since).start).toEqual(since);
});

it('stays in the previous anniversary right before the next one', () => {
  const since = new Date('2026-09-10T13:00:00Z');
  expect(usagePeriod(new Date('2026-10-10T12:59:59Z'), since)).toEqual({
    start: since,
    end: new Date('2026-10-10T13:00:00Z'),
  });
});

it('counts anniversaries from the anchor when the day is clamped', () => {
  const since = new Date('2026-01-31T18:00:00Z');
  expect(usagePeriod(new Date('2026-03-05T12:00:00Z'), since)).toEqual({
    start: new Date('2026-02-28T18:00:00Z'),
    end: new Date('2026-03-31T18:00:00Z'),
  });
});

it('starts at the subscription when asked before it', () => {
  const since = new Date('2026-09-10T13:00:00Z');
  expect(usagePeriod(new Date('2026-09-01T00:00:00Z'), since).start).toEqual(since);
});
