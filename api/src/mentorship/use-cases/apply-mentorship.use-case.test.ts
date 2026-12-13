import { application, decisionFor, mentorshipKit } from '../../../test/mentorship-setup';
import { ApplyMentorshipUseCase } from './apply-mentorship.use-case';

function setup() {
  const kit = mentorshipKit();
  const useCase = new ApplyMentorshipUseCase(
    kit.database,
    kit.clock,
    kit.mentorships,
    kit.profiles,
    kit.states,
  );
  return { ...kit, useCase };
}

it('records a pending application and stores the linkedin handle on the profile', async () => {
  const { useCase, profileRepository } = setup();
  const state = await useCase.execute('u1', application);
  expect(state).toMatchObject({
    status: 'pending',
    linkedinUrl: 'linkedin.com/in/ana-souza',
    jobTitle: 'Analista',
  });
  const profile = await profileRepository.find(null, 'u1');
  expect(profile.connections.linkedin).toBe('linkedin.com/in/ana-souza');
});

it('refuses a second application while pending or verified', async () => {
  const { useCase, decisions, database, clock } = setup();
  await useCase.execute('u1', application);
  await expect(useCase.execute('u1', application)).rejects.toMatchObject({
    code: 'already_requested',
  });
  await database.transaction((tx) =>
    decisions.decideApplication(tx, decisionFor('u1', 'verified', 1), clock.now()),
  );
  await expect(useCase.execute('u1', application)).rejects.toMatchObject({
    code: 'already_requested',
  });
});

it('blocks a retry before seven days and allows it afterwards', async () => {
  const { useCase, decisions, database, clock, mentorships } = setup();
  await useCase.execute('u1', application);
  await database.transaction((tx) =>
    decisions.decideApplication(tx, decisionFor('u1', 'refused', 1), clock.now()),
  );
  clock.advance(6 * 86_400_000);
  await expect(useCase.execute('u1', application)).rejects.toMatchObject({
    code: 'retry_too_soon',
  });
  clock.advance(86_400_000);
  const state = await useCase.execute('u1', application);
  expect(state.status).toBe('pending');
  expect(mentorships.records.get('u1')?.decidedAt).toBeNull();
});

it('keeps every submission and bumps the version on each one', async () => {
  const { useCase, decisions, database, clock, mentorships } = setup();
  await useCase.execute('u1', application);
  const first = mentorships.records.get('u1');
  expect(first).toMatchObject({ version: 1 });
  await database.transaction((tx) =>
    decisions.decideApplication(tx, decisionFor('u1', 'refused', 1), clock.now()),
  );
  clock.advance(7 * 86_400_000);
  await useCase.execute('u1', { ...application, jobTitle: 'Dev pleno' });
  const current = mentorships.records.get('u1');
  expect(current).toMatchObject({ status: 'pending', jobTitle: 'Dev pleno', version: 3 });
  const history = await mentorships.listApplications(null, 'u1');
  expect(history.map((entry) => [entry.jobTitle, entry.status])).toEqual([
    ['Dev pleno', 'pending'],
    ['Analista', 'refused'],
  ]);
  expect(current?.currentApplicationId).toBe(history[0]?.id);
  expect(first?.currentApplicationId).toBe(history[1]?.id);
});
