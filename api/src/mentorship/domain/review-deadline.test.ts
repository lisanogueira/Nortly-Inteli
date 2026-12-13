import { reviewDeadline } from './review-deadline';

it('moves a friday evening application to the next friday at the same time', () => {
  expect(reviewDeadline(new Date('2026-10-23T21:00:00.000Z')).toISOString()).toBe(
    '2026-10-30T21:00:00.000Z',
  );
});

it('counts five weekdays from a monday', () => {
  expect(reviewDeadline(new Date('2026-10-19T12:30:15.250Z')).toISOString()).toBe(
    '2026-10-26T12:30:15.250Z',
  );
});

it('skips the weekend for a saturday application', () => {
  expect(reviewDeadline(new Date('2026-10-24T13:00:00.000Z')).toISOString()).toBe(
    '2026-10-30T13:00:00.000Z',
  );
});

it('uses the Sao Paulo day for a late night application', () => {
  expect(reviewDeadline(new Date('2026-10-24T02:00:00.000Z')).toISOString()).toBe(
    '2026-10-31T02:00:00.000Z',
  );
});
