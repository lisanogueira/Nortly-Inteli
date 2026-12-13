import { application, mentorshipKit } from '../../../test/mentorship-setup';
import { newId } from '../../common/ids';
import { ListReviewsUseCase } from './list-reviews.use-case';

it('lists pending applications and trails in review with real names', async () => {
  const { database, decisions, mentorships, trails, clock } = mentorshipKit();
  mentorships.people.set('u1', { name: 'Ana Souza', email: 'ana@nortly.dev' });
  await mentorships.submitApplication(null, {
    userId: 'u1',
    id: newId(),
    jobTitle: application.jobTitle,
    reason: application.reason,
    linkedinUrl: application.linkedinUrl,
    submittedAt: clock.now(),
  });
  await trails.create(null, {
    id: 't1',
    mentorId: 'u1',
    name: 'Trilha',
    careerId: 'eixo-perfil',
    steps: ['A'],
    submittedAt: clock.now(),
  });
  const reviews = await new ListReviewsUseCase(database, decisions).execute();
  expect(reviews.mentorships).toEqual([
    {
      userId: 'u1',
      name: 'Ana Souza',
      email: 'ana@nortly.dev',
      linkedinUrl: 'linkedin.com/in/ana-souza',
      jobTitle: 'Analista',
      reason: 'Quero ajudar quem começa.',
      submittedAt: '2026-10-21T15:00:00.000Z',
    },
  ]);
  expect(reviews.trails).toEqual([
    {
      id: 't1',
      mentorId: 'u1',
      mentorName: 'u1',
      name: 'Trilha',
      careerId: 'eixo-perfil',
      steps: ['A'],
      submittedAt: '2026-10-21T15:00:00.000Z',
    },
  ]);
});
