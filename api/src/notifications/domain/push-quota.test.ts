import { pushAllowed } from './push-quota';

it('allows a push below the daily limit', () => {
  expect(pushAllowed(1, 2)).toBe(true);
});

it('blocks a push at the daily limit', () => {
  expect(pushAllowed(2, 2)).toBe(false);
});
