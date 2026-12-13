import { FakeClock } from '../../test/fakes/clock';
import { loginFailureLimit, loginFailureTrackedEmails } from '../config/rate-limits';
import { LoginThrottle } from './login-throttle';

function setup() {
  const clock = new FakeClock(new Date('2026-10-21T12:00:00Z'));
  return { clock, throttle: new LoginThrottle(clock) };
}

function failTimes(throttle: LoginThrottle, email: string, times: number): void {
  for (let attempt = 0; attempt < times; attempt += 1) throttle.recordFailure(email);
}

it('allows an email below the failure limit', () => {
  const { throttle } = setup();
  failTimes(throttle, 'a@nortly.dev', loginFailureLimit.max - 1);
  expect(() => {
    throttle.assertAllowed('a@nortly.dev');
  }).not.toThrow();
});

it('blocks at the limit with the remaining seconds', () => {
  const { throttle, clock } = setup();
  failTimes(throttle, 'a@nortly.dev', loginFailureLimit.max);
  clock.advance(60_000);
  expect(() => {
    throttle.assertAllowed('a@nortly.dev');
  }).toThrow(expect.objectContaining({ status: 429, retryAfterSeconds: 840 }));
});

it('normalizes the email key', () => {
  const { throttle } = setup();
  failTimes(throttle, '  A@Nortly.dev ', loginFailureLimit.max);
  expect(() => {
    throttle.assertAllowed('a@nortly.dev');
  }).toThrow();
});

it('does not affect other emails', () => {
  const { throttle } = setup();
  failTimes(throttle, 'a@nortly.dev', loginFailureLimit.max);
  expect(() => {
    throttle.assertAllowed('b@nortly.dev');
  }).not.toThrow();
});

it('forgets failures after the window', () => {
  const { throttle, clock } = setup();
  failTimes(throttle, 'a@nortly.dev', loginFailureLimit.max);
  clock.advance(loginFailureLimit.timeWindow);
  expect(() => {
    throttle.assertAllowed('a@nortly.dev');
  }).not.toThrow();
});

it('clears the count on success', () => {
  const { throttle } = setup();
  failTimes(throttle, 'a@nortly.dev', loginFailureLimit.max);
  throttle.clear('a@nortly.dev');
  expect(() => {
    throttle.assertAllowed('a@nortly.dev');
  }).not.toThrow();
});

it('evicts the oldest entry when too many emails are tracked', () => {
  const { throttle } = setup();
  failTimes(throttle, 'first@nortly.dev', loginFailureLimit.max);
  for (let index = 0; index < loginFailureTrackedEmails; index += 1) {
    throttle.recordFailure(`user-${index}@nortly.dev`);
  }
  expect(() => {
    throttle.assertAllowed('first@nortly.dev');
  }).not.toThrow();
});
