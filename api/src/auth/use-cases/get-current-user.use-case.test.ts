import { fakeDatabase } from '../../../test/fakes/database';
import { FakePlanTierReader } from '../../../test/fakes/plan-tier-reader';
import { FakeUserRepository } from '../../../test/fakes/user-repository';
import type { UserRecord } from '../interfaces/user.repository';
import { GetCurrentUserUseCase } from './get-current-user.use-case';

const ana: UserRecord = {
  id: 'user-1',
  name: 'Ana',
  email: 'ana@nortly.dev',
  phone: null,
  passwordHash: 'hashed:x',
  provider: 'email',
  role: 'user',
  onboardingCompletedAt: null,
};

function setup(user: UserRecord = ana) {
  const planTiers = new FakePlanTierReader();
  const useCase = new GetCurrentUserUseCase(
    fakeDatabase(),
    new FakeUserRepository([user]),
    planTiers,
  );
  return { useCase, planTiers };
}

it('returns the user view of the principal', async () => {
  const { useCase } = setup();
  await expect(useCase.execute({ userId: 'user-1', role: 'user' })).resolves.toEqual({
    id: 'user-1',
    name: 'Ana',
    email: 'ana@nortly.dev',
    provider: 'email',
    onboardingCompleted: false,
    plan: 'free',
  });
});

it('reports onboardingCompleted when onboardingCompletedAt is set', async () => {
  const { useCase } = setup({ ...ana, onboardingCompletedAt: new Date() });
  await expect(useCase.execute({ userId: 'user-1', role: 'user' })).resolves.toMatchObject({
    onboardingCompleted: true,
  });
});

it('reads the plan from the plan tier reader', async () => {
  const { useCase, planTiers } = setup();
  planTiers.tier = 'paid';
  await expect(useCase.execute({ userId: 'user-1', role: 'user' })).resolves.toMatchObject({
    plan: 'paid',
  });
});

it('fails with unauthenticated when the user no longer exists', async () => {
  const { useCase } = setup();
  await expect(useCase.execute({ userId: 'user-gone', role: 'user' })).rejects.toMatchObject({
    status: 401,
    code: 'unauthenticated',
  });
});
