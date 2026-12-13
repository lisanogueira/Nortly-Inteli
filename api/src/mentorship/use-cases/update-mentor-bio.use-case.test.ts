import { decisionFor, mentorshipKit } from '../../../test/mentorship-setup';
import { newId } from '../../common/ids';
import { UpdateMentorBioUseCase } from './update-mentor-bio.use-case';

function setup() {
  const kit = mentorshipKit();
  const useCase = new UpdateMentorBioUseCase(kit.database, kit.mentorships, kit.states);
  const apply = () =>
    kit.mentorships.submitApplication(null, {
      id: newId(),
      userId: 'u1',
      jobTitle: 'Analista',
      reason: 'Quero ajudar quem começa.',
      linkedinUrl: 'linkedin.com/in/ana',
      submittedAt: kit.clock.now(),
    });
  return { ...kit, useCase, apply };
}

it('saves the bio of a verified mentor and returns the state', async () => {
  const { useCase, apply, database, decisions, clock } = setup();
  const pending = await apply();
  await database.transaction((tx) =>
    decisions.decideApplication(tx, decisionFor('u1', 'verified', pending.version), clock.now()),
  );
  const state = await useCase.execute('u1', { bio: 'Ensino back-end.' });
  expect(state).toMatchObject({ status: 'verified', bio: 'Ensino back-end.' });
});

it('refuses anybody who is not a verified mentor', async () => {
  const { useCase, apply, mentorships } = setup();
  const setBio = vi.spyOn(mentorships, 'setBio');
  await expect(useCase.execute('u1', { bio: 'Oi' })).rejects.toMatchObject({
    status: 403,
    code: 'not_a_mentor',
  });
  await apply();
  await expect(useCase.execute('u1', { bio: 'Oi' })).rejects.toMatchObject({
    status: 403,
    code: 'not_a_mentor',
  });
  expect(setBio).not.toHaveBeenCalled();
});
