import { application, mentorshipKit } from '../../../test/mentorship-setup';
import { newId } from '../../common/ids';
import { SubmitMentorTrailUseCase } from './submit-mentor-trail.use-case';

const input = { name: 'Minha trilha', career: 'eixo-prova', steps: ['APIs'] };

async function setup(verify = true) {
  const kit = mentorshipKit();
  const useCase = new SubmitMentorTrailUseCase(
    kit.database,
    kit.clock,
    kit.mentorships,
    kit.trails,
    kit.content,
  );
  if (verify) {
    await kit.mentorships.submitApplication(null, {
      userId: 'u1',
      id: newId(),
      jobTitle: application.jobTitle,
      reason: application.reason,
      linkedinUrl: application.linkedinUrl,
      submittedAt: kit.clock.now(),
    });
    await kit.mentorships.transition(null, {
      userId: 'u1',
      expectedVersion: 1,
      expectedStatus: 'pending',
      status: 'verified',
      decidedAt: kit.clock.now(),
    });
  }
  return { ...kit, useCase };
}

it('stores a trail in review for a verified mentor', async () => {
  const { useCase } = await setup();
  const result = await useCase.execute('u1', input);
  expect(result.trail).toMatchObject({ status: 'review', career: 'eixo-prova', steps: ['APIs'] });
});

it('requires verification', async () => {
  const { useCase } = await setup(false);
  await expect(useCase.execute('u1', input)).rejects.toMatchObject({ code: 'not_verified' });
});

it('rejects an unpublished career', async () => {
  const { useCase } = await setup();
  await expect(
    useCase.execute('u1', { ...input, career: 'simulado-adaptativo' }),
  ).rejects.toMatchObject({
    code: 'invalid_trail',
  });
});

it('rejects a second trail while one is in review and accepts after a decision', async () => {
  const { useCase, trails } = await setup();
  const first = await useCase.execute('u1', input);
  await expect(useCase.execute('u1', input)).rejects.toMatchObject({ code: 'trail_in_review' });
  await trails.transition(null, {
    id: first.trail?.id ?? '',
    expectedVersion: 1,
    expectedStatus: 'review',
    status: 'adjust',
    decidedAt: new Date(),
  });
  await expect(useCase.execute('u1', input)).resolves.toMatchObject({
    trail: { status: 'review' },
  });
});

it('locks the mentor before reading the latest trail', async () => {
  const { useCase, trails } = await setup();
  await useCase.execute('u1', input);
  expect(trails.calls).toEqual(['lockMentor', 'latestOf']);
});
