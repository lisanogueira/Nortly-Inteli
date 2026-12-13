import { toUser } from './user-view';

const record = {
  id: 'user-1',
  name: 'Ana',
  email: 'ana@nortly.dev',
  provider: 'google',
  onboardingCompletedAt: null,
} as const;

it('maps a pending onboarding to onboardingCompleted false', () => {
  expect(toUser(record, 'free')).toEqual({
    id: 'user-1',
    name: 'Ana',
    email: 'ana@nortly.dev',
    provider: 'google',
    onboardingCompleted: false,
    plan: 'free',
  });
});

it('maps a finished onboarding and the paid plan', () => {
  expect(toUser({ ...record, onboardingCompletedAt: new Date() }, 'paid')).toMatchObject({
    onboardingCompleted: true,
    plan: 'paid',
  });
});
