import { FakePlanTierReader } from '../../../test/fakes/plan-tier-reader';
import { FakeStudyActivityRepository } from '../../../test/fakes/study-activity-repository';
import { FakeUserRepository } from '../../../test/fakes/user-repository';
import { FakeXpEventRepository } from '../../../test/fakes/xp-event-repository';
import { profileKit } from '../../../test/profile-setup';
import { trailKit } from '../../../test/trail-setup';
import { StudyDays, XpLedger } from '../../progress';
import { defaultPrivacy } from '../domain/privacy';
import { GetProfileUseCase } from './get-profile.use-case';

const ana = {
  id: 'u1',
  name: 'Ana',
  email: 'ana@nortly.dev',
  phone: null,
  passwordHash: null,
  provider: 'email' as const,
  role: 'user' as const,
  onboardingCompletedAt: null,
};

async function setup(enroll = true) {
  const profile = profileKit();
  const trail = trailKit();
  const ledger = new XpLedger(new FakeXpEventRepository());
  if (enroll)
    await trail.database.transaction((tx) =>
      trail.trails.enroll(tx, 'u1', 'eixo-prova', trail.clock.now()),
    );
  const useCase = new GetProfileUseCase(
    trail.database,
    trail.clock,
    new FakeUserRepository([ana]),
    new FakePlanTierReader(),
    profile.profiles,
    profile.avatars,
    trail.trails,
    ledger,
    new StudyDays(new FakeStudyActivityRepository(), ledger),
  );
  return { ...profile, trail, useCase };
}

it('builds the overview with defaults and a fresh preview', async () => {
  const { useCase } = await setup();
  await expect(useCase.execute('u1')).resolves.toEqual({
    name: 'Ana',
    avatarUrl: null,
    plan: 'free',
    privacy: defaultPrivacy,
    preview: { careerName: 'Back-end', level: 1, streakDays: 0, xpTotal: 0, xpToNextLevel: 100 },
    situation: null,
    jobTitle: '',
    targetCourse: null,
    connections: { linkedin: null, github: null },
    maxNotificationsPerDay: 2,
  });
});

it('requires onboarding', async () => {
  const { useCase } = await setup(false);
  await expect(useCase.execute('u1')).rejects.toMatchObject({ code: 'onboarding_required' });
});

it('drops a stored situation that is not in the catalog', async () => {
  const { useCase, profileRepository } = await setup();
  await profileRepository.saveAbout(null, 'u1', { situation: 'astronaut', jobTitle: '' });
  await expect(useCase.execute('u1')).resolves.toMatchObject({ situation: null });
});

it('keeps a valid situation', async () => {
  const { useCase, profileRepository } = await setup();
  await profileRepository.saveAbout(null, 'u1', { situation: 'other-area', jobTitle: 'Analista' });
  await expect(useCase.execute('u1')).resolves.toMatchObject({
    situation: 'other-area',
    jobTitle: 'Analista',
  });
});

it('shows a known course and drops an unknown one', async () => {
  const { useCase, profileRepository } = await setup();
  await profileRepository.saveAbout(null, 'u1', {
    situation: 'studying',
    jobTitle: '',
    targetCourse: 'sistemas-informacao',
  });
  await expect(useCase.execute('u1')).resolves.toMatchObject({
    targetCourse: 'sistemas-informacao',
  });
  await profileRepository.saveAbout(null, 'u1', {
    situation: 'studying',
    jobTitle: '',
    targetCourse: 'medicina',
  });
  await expect(useCase.execute('u1')).resolves.toMatchObject({ targetCourse: null });
});
