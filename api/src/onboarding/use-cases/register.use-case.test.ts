import { FakePasswordHasher } from '../../../test/fakes/password-hasher';
import { FakePlanTierReader } from '../../../test/fakes/plan-tier-reader';
import { FakeRefreshTokenRepository } from '../../../test/fakes/refresh-token-repository';
import { fakeSessionIssuer } from '../../../test/fakes/session';
import { answers, onboardingKit } from '../../../test/onboarding-setup';
import { RegisterUseCase } from './register.use-case';

function setup() {
  const kit = onboardingKit();
  const refreshTokens = new FakeRefreshTokenRepository();
  const useCase = new RegisterUseCase(
    kit.database,
    kit.clock,
    kit.users,
    new FakePasswordHasher(),
    new FakePlanTierReader(),
    fakeSessionIssuer(refreshTokens, kit.users),
    kit.writer,
  );
  return { ...kit, refreshTokens, useCase };
}

const emailInput = {
  ...answers,
  method: 'email' as const,
  email: '  BIA@Nortly.dev ',
  password: 'segredo123',
};

it('registers by email with a normalized address and hashed password', async () => {
  const { useCase, users, enrollments, refreshTokens } = setup();
  const result = await useCase.execute(emailInput);
  expect(result).toMatchObject({
    careerId: 'eixo-prova',
    firstTaskId: 'be-t1',
    user: { name: 'Bia', email: 'bia@nortly.dev', provider: 'email', onboardingCompleted: true },
  });
  const created = users.users.find((user) => user.email === 'bia@nortly.dev');
  expect(created).toMatchObject({ passwordHash: 'hashed:segredo123', phone: '+5511912345678' });
  expect(enrollments.enrollments.get(created?.id ?? '')).toBe('eixo-prova');
  expect(refreshTokens.tokens).toHaveLength(1);
  expect(result.access.length).toBeGreaterThan(0);
});

it('requires a valid email and a password of eight characters for email sign-up', async () => {
  const { useCase } = setup();
  for (const patch of [
    { password: undefined },
    { password: 'curta' },
    { email: undefined },
    { email: 'sem-arroba' },
  ]) {
    await expect(useCase.execute({ ...emailInput, ...patch })).rejects.toMatchObject({
      status: 422,
      code: 'invalid_account',
    });
  }
});

it('rejects an email that already has an account', async () => {
  const { useCase } = setup();
  await expect(useCase.execute({ ...emailInput, email: 'ana@nortly.dev' })).rejects.toMatchObject({
    status: 409,
    code: 'email_taken',
  });
});

it('propagates career_unavailable and phone_taken', async () => {
  const { useCase, users } = setup();
  await expect(
    useCase.execute({ ...emailInput, careerId: 'simulado-adaptativo' }),
  ).rejects.toMatchObject({
    code: 'career_unavailable',
  });
  const first = users.users[0];
  if (first) first.phone = '+5511912345678';
  await expect(useCase.execute({ ...emailInput, email: 'outra@nortly.dev' })).rejects.toMatchObject(
    {
      status: 409,
      code: 'phone_taken',
    },
  );
});

it('stamps the password change from the clock', async () => {
  const { useCase, users, clock } = setup();
  clock.advance(new Date('2026-10-21T12:00:00Z').getTime() - clock.now().getTime());
  await useCase.execute(emailInput);
  const created = users.users.find((user) => user.email === 'bia@nortly.dev');
  expect(users.passwordChangedAt.get(created?.id ?? '')).toEqual(new Date('2026-10-21T12:00:00Z'));
});
