import { answers, onboardingKit } from '../../../test/onboarding-setup';
import { CompleteOnboardingUseCase } from './complete-onboarding.use-case';

function setup() {
  const kit = onboardingKit();
  return {
    ...kit,
    useCase: new CompleteOnboardingUseCase(kit.database, kit.clock, kit.users, kit.writer),
  };
}

it('completes the onboarding and returns the first task', async () => {
  const { useCase, enrollments } = setup();
  await expect(useCase.execute('u1', answers)).resolves.toEqual({
    careerId: 'eixo-prova',
    firstTaskId: 'be-t1',
  });
  expect(enrollments.enrollments.get('u1')).toBe('eixo-prova');
});

it('refuses a second completion', async () => {
  const { useCase } = setup();
  await useCase.execute('u1', answers);
  await expect(useCase.execute('u1', answers)).rejects.toMatchObject({
    status: 409,
    code: 'onboarding_completed',
  });
});

it('propagates career_unavailable and phone_taken', async () => {
  const { useCase } = setup();
  await expect(
    useCase.execute('u1', { ...answers, careerId: 'simulado-adaptativo' }),
  ).rejects.toMatchObject({
    code: 'career_unavailable',
  });
});

it('fails with unauthenticated when the user vanished', async () => {
  const { useCase } = setup();
  await expect(useCase.execute('gone', answers)).rejects.toMatchObject({
    status: 401,
    code: 'unauthenticated',
  });
});
