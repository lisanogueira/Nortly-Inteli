import { InFlightAnalyses } from './in-flight-analyses';

it('grants the slot once per user until released', () => {
  const guard = new InFlightAnalyses();
  expect(guard.tryAcquire('u1')).toBe(true);
  expect(guard.tryAcquire('u1')).toBe(false);
  expect(guard.tryAcquire('u2')).toBe(true);
  guard.release('u1');
  expect(guard.tryAcquire('u1')).toBe(true);
});

it('ignores releasing a user without a slot', () => {
  const guard = new InFlightAnalyses();
  expect(() => {
    guard.release('ghost');
  }).not.toThrow();
});
