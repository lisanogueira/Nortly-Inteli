import { mentorshipKit } from '../../../test/mentorship-setup';
import type { MentorshipStatus } from '../../mentorship';
import { ListMentorshipsUseCase } from './list-mentorships.use-case';

interface Seed {
  userId: string;
  status: MentorshipStatus;
  submittedAt: string;
  decidedAt?: string;
  name?: string;
}

function setup(seeds: Seed[]) {
  const kit = mentorshipKit();
  for (const seed of seeds) {
    kit.mentorships.records.set(seed.userId, {
      userId: seed.userId,
      status: seed.status,
      jobTitle: 'Analista',
      reason: 'Quero ajudar quem começa.',
      linkedinUrl: 'linkedin.com/in/x',
      bio: '',
      submittedAt: new Date(seed.submittedAt),
      decidedAt: seed.decidedAt ? new Date(seed.decidedAt) : null,
      version: 2,
      currentApplicationId: `app-${seed.userId}`,
    });
    kit.mentorships.people.set(seed.userId, {
      name: seed.name ?? seed.userId.toUpperCase(),
      email: `${seed.userId}@nortly.dev`,
    });
  }
  return { ...kit, useCase: new ListMentorshipsUseCase(kit.database, kit.reviews) };
}

const friday = '2026-10-23T21:00:00.000Z';

it('orders pending requests by due date and pages through equal dates without gaps', async () => {
  const { useCase } = setup([
    { userId: 'u3', status: 'pending', submittedAt: friday },
    { userId: 'u1', status: 'pending', submittedAt: friday },
    { userId: 'u2', status: 'pending', submittedAt: friday },
    { userId: 'u0', status: 'pending', submittedAt: '2026-10-20T12:00:00.000Z' },
    {
      userId: 'v1',
      status: 'verified',
      submittedAt: '2026-10-01T12:00:00.000Z',
      decidedAt: friday,
    },
  ]);
  const first = await useCase.execute({ status: 'pending', limit: 2 });
  expect(first.items.map((item) => item.userId)).toEqual(['u0', 'u1']);
  expect(first.items[1]).toMatchObject({
    status: 'pending',
    submittedAt: friday,
    dueAt: '2026-10-30T21:00:00.000Z',
    decidedAt: null,
    version: 2,
    name: 'U1',
    email: 'u1@nortly.dev',
    jobTitle: 'Analista',
  });
  const second = await useCase.execute({
    status: 'pending',
    limit: 2,
    cursor: first.nextCursor ?? '',
  });
  expect(second.items.map((item) => item.userId)).toEqual(['u2', 'u3']);
  expect(second.nextCursor).toBeNull();
});

it('orders decided requests by decision date, most recent first', async () => {
  const { useCase } = setup([
    { userId: 'a', status: 'refused', submittedAt: friday, decidedAt: '2026-10-24T10:00:00.000Z' },
    { userId: 'b', status: 'refused', submittedAt: friday, decidedAt: '2026-10-25T10:00:00.000Z' },
    { userId: 'c', status: 'refused', submittedAt: friday, decidedAt: '2026-10-25T10:00:00.000Z' },
    { userId: 'd', status: 'verified', submittedAt: friday, decidedAt: '2026-10-26T10:00:00.000Z' },
  ]);
  const first = await useCase.execute({ status: 'refused', limit: 1 });
  expect(first.items).toEqual([
    expect.objectContaining({ userId: 'b', dueAt: null, decidedAt: '2026-10-25T10:00:00.000Z' }),
  ]);
  const rest = await useCase.execute({
    status: 'refused',
    limit: 5,
    cursor: first.nextCursor ?? '',
  });
  expect(rest.items.map((item) => item.userId)).toEqual(['c', 'a']);
});

it('lists every status by submission date, most recent first, without a filter', async () => {
  const { useCase } = setup([
    { userId: 'a', status: 'pending', submittedAt: '2026-10-20T10:00:00.000Z' },
    { userId: 'b', status: 'verified', submittedAt: '2026-10-22T10:00:00.000Z', decidedAt: friday },
  ]);
  const page = await useCase.execute({ limit: 20 });
  expect(page.items.map((item) => item.userId)).toEqual(['b', 'a']);
});

it('searches by name or e-mail ignoring case', async () => {
  const { useCase } = setup([
    { userId: 'ana', status: 'pending', submittedAt: friday, name: 'Ana Souza' },
    { userId: 'bia', status: 'pending', submittedAt: friday, name: 'Beatriz' },
  ]);
  const byName = await useCase.execute({ q: 'SOUZA', limit: 20 });
  expect(byName.items.map((item) => item.userId)).toEqual(['ana']);
  const byEmail = await useCase.execute({ q: 'bia@', limit: 20 });
  expect(byEmail.items.map((item) => item.userId)).toEqual(['bia']);
});

it('hides closed accounts', async () => {
  const { useCase, mentorships } = setup([
    { userId: 'ana', status: 'pending', submittedAt: friday },
    { userId: 'bia', status: 'pending', submittedAt: friday },
  ]);
  mentorships.closed.add('bia');
  const page = await useCase.execute({ status: 'pending', limit: 20 });
  expect(page.items.map((item) => item.userId)).toEqual(['ana']);
});

it('rejects a malformed cursor or one from another filter', async () => {
  const { useCase } = setup([
    { userId: 'u1', status: 'pending', submittedAt: friday },
    { userId: 'u2', status: 'pending', submittedAt: friday },
  ]);
  await expect(
    useCase.execute({ status: 'pending', limit: 20, cursor: 'nope' }),
  ).rejects.toMatchObject({ status: 422, code: 'invalid_query' });
  const page = await useCase.execute({ status: 'pending', limit: 1 });
  await expect(
    useCase.execute({ status: 'verified', limit: 1, cursor: page.nextCursor ?? '' }),
  ).rejects.toMatchObject({ status: 422, code: 'invalid_query' });
});
