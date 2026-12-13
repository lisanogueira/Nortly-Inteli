import { testCareers } from '../../test/catalog-data';
import { FakeContentRepository } from '../../test/fakes/content-repository';
import { answers, onboardingKit } from '../../test/onboarding-setup';
import { OnboardingWriter } from './onboarding-writer';

const at = new Date('2026-10-21T15:00:00Z');

async function apply(kit = onboardingKit(), overrides = {}) {
  const user = kit.users.users[0];
  if (!user) throw new Error('fixture');
  const result = await kit.database.transaction((tx) =>
    kit.writer.apply(tx, user, { ...answers, ...overrides }, at),
  );
  return { kit, result };
}

it('stores the profile, completes the user and enrolls on the career', async () => {
  const { kit, result } = await apply();
  expect(result).toMatchObject({ careerId: 'eixo-prova', firstTaskId: 'be-t1' });
  expect(result.user).toMatchObject({
    name: 'Bia',
    phone: '+5511912345678',
    onboardingCompletedAt: at,
  });
  expect(kit.profiles.profiles).toEqual([
    {
      userId: 'u1',
      level: 'courses',
      startingPoint: 'studying',
      knowsGoal: true,
      reminderTime: '19:30',
      discoveryAnswers: [],
      completedAt: at,
    },
  ]);
  expect(kit.enrollments.enrollments.get('u1')).toBe('eixo-prova');
});

it('rejects an unknown or unpublished career', async () => {
  await expect(apply(onboardingKit(), { careerId: 'simulado-adaptativo' })).rejects.toMatchObject({
    status: 422,
    code: 'career_unavailable',
  });
  await expect(apply(onboardingKit(), { careerId: 'nope' })).rejects.toMatchObject({
    code: 'career_unavailable',
  });
});

it('rejects a phone that belongs to another user', async () => {
  const kit = onboardingKit();
  kit.users.users.push({
    id: 'u2',
    name: 'Outra',
    email: 'outra@nortly.dev',
    phone: '+5511912345678',
    passwordHash: null,
    provider: 'email',
    role: 'user',
    onboardingCompletedAt: null,
  });
  await expect(apply(kit)).rejects.toMatchObject({ status: 409, code: 'phone_taken' });
  expect(kit.profiles.profiles).toHaveLength(0);
});

it('lets a user keep their own phone', async () => {
  const kit = onboardingKit();
  const first = kit.users.users[0];
  if (first) first.phone = '+5511912345678';
  const { result } = await apply(kit);
  expect(result.careerId).toBe('eixo-prova');
});

it('treats a published career without a current revision as unavailable', async () => {
  const kit = onboardingKit();
  const bare = testCareers.map((career) =>
    career.id === 'eixo-prova' ? { ...career, revisionId: null } : career,
  );
  const writer = new OnboardingWriter(
    kit.users,
    new FakeContentRepository(bare),
    kit.profiles,
    kit.trails,
  );
  const user = kit.users.users[0];
  if (!user) throw new Error('fixture');
  await expect(
    kit.database.transaction((tx) => writer.apply(tx, user, answers, at)),
  ).rejects.toMatchObject({ status: 422, code: 'career_unavailable' });
  expect(kit.enrollments.enrollments.size).toBe(0);
});
