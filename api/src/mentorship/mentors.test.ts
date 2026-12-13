import { application, mentorshipKit } from '../../test/mentorship-setup';
import { newId } from '../common/ids';

const at = new Date('2026-10-21T15:00:00Z');

async function setup() {
  const kit = mentorshipKit();
  for (const userId of ['m1', 'm2']) {
    await kit.mentorships.submitApplication(null, {
      userId,
      id: newId(),
      jobTitle: `Cargo ${userId}`,
      reason: application.reason,
      linkedinUrl: application.linkedinUrl,
      submittedAt: at,
    });
  }
  await kit.mentorships.transition(null, {
    userId: 'm1',
    expectedVersion: 1,
    expectedStatus: 'pending',
    status: 'verified',
    decidedAt: at,
  });
  await kit.mentorships.setBio(null, 'm1', 'Bio da m1');
  await kit.trails.create(null, {
    id: 't1',
    mentorId: 'm1',
    name: 'A',
    careerId: 'eixo-perfil',
    steps: ['x'],
    submittedAt: at,
  });
  await kit.trails.transition(null, {
    id: 't1',
    expectedVersion: 1,
    expectedStatus: 'review',
    status: 'approved',
    decidedAt: at,
  });
  return kit;
}

it('lists verified mentors with their approved trail count', async () => {
  const { mentors, database } = await setup();
  await expect(database.transaction((tx) => mentors.listVerified(tx))).resolves.toEqual([
    { userId: 'm1', jobTitle: 'Cargo m1', bio: 'Bio da m1', trailsPublished: 1 },
  ]);
});

it('finds one verified mentor and ignores the others', async () => {
  const { mentors, database } = await setup();
  expect(await database.transaction((tx) => mentors.find(tx, 'm1'))).toMatchObject({
    userId: 'm1',
  });
  expect(await database.transaction((tx) => mentors.find(tx, 'm2'))).toBeNull();
});

it('filters ids down to verified mentors', async () => {
  const { mentors, database } = await setup();
  const verified = await database.transaction((tx) =>
    mentors.verifiedAmong(tx, ['m1', 'm2', 'other']),
  );
  expect([...verified]).toEqual(['m1']);
});
