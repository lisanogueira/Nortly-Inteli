import { decisionFor, mentorshipKit } from '../../../test/mentorship-setup';
import { newId } from '../../common/ids';
import { GetMentorshipUseCase } from './get-mentorship.use-case';

it('starts at none using the profile as fallback', async () => {
  const { database, states, profiles } = mentorshipKit();
  await database.transaction((tx) =>
    profiles.setConnection(tx, 'u1', 'linkedin', 'linkedin.com/in/ana'),
  );
  const state = await new GetMentorshipUseCase(database, states).execute('u1');
  expect(state).toMatchObject({
    status: 'none',
    linkedinUrl: 'linkedin.com/in/ana',
    jobTitle: null,
    reviewBusinessDays: 5,
    retryDays: 7,
  });
});

it('reports the reason of the current refusal', async () => {
  const { database, states, mentorships, decisions, clock } = mentorshipKit();
  const submit = () =>
    mentorships.submitApplication(null, {
      id: newId(),
      userId: 'u1',
      jobTitle: 'Analista',
      reason: 'Quero ajudar quem começa.',
      linkedinUrl: 'linkedin.com/in/ana',
      submittedAt: clock.now(),
    });
  const useCase = new GetMentorshipUseCase(database, states);
  const pending = await submit();
  await database.transaction((tx) =>
    decisions.decideApplication(tx, decisionFor('u1', 'refused', pending.version), clock.now()),
  );
  expect(await useCase.execute('u1')).toMatchObject({
    status: 'refused',
    decisionReason: 'Perfil sem experiência na área',
  });
  await submit();
  expect(await useCase.execute('u1')).toMatchObject({ status: 'pending', decisionReason: null });
});
