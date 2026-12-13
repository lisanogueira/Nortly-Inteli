import { mentorshipKit } from '../../../test/mentorship-setup';
import { ListMentorTrailsUseCase } from './list-mentor-trails.use-case';

async function setup() {
  const kit = mentorshipKit();
  const submit = (id: string, mentorId: string, careerId: string, submittedAt: string) =>
    kit.trails.create(null, {
      id,
      mentorId,
      name: `Trilha ${id}`,
      careerId,
      steps: ['A'],
      submittedAt: new Date(submittedAt),
    });
  await submit('t1', 'm1', 'eixo-perfil', '2026-10-20T12:00:00Z');
  await submit('t2', 'm2', 'eixo-perfil', '2026-10-21T12:00:00Z');
  await submit('t3', 'm1', 'eixo-prova', '2026-10-21T12:00:00Z');
  await submit('t4', 'm2', 'eixo-prova', '2026-10-22T12:00:00Z');
  await kit.trails.transition(null, {
    id: 't2',
    expectedVersion: 1,
    expectedStatus: 'review',
    status: 'approved',
    decidedAt: new Date('2026-10-23T12:00:00Z'),
  });
  return { ...kit, useCase: new ListMentorTrailsUseCase(kit.database, kit.trailReviews) };
}

it('lists the queue oldest first and everything else newest first', async () => {
  const { useCase } = await setup();
  const queue = await useCase.execute({ status: 'review', limit: 20 });
  expect(queue.items.map((item) => item.id)).toEqual(['t1', 't3', 't4']);
  const all = await useCase.execute({ limit: 20 });
  expect(all.items.map((item) => item.id)).toEqual(['t4', 't2', 't3', 't1']);
  expect(queue.items[0]).toEqual({
    id: 't1',
    name: 'Trilha t1',
    status: 'review',
    mentor: { id: 'm1', name: 'm1' },
    career: { id: 'eixo-perfil', name: 'eixo-perfil' },
    submittedAt: '2026-10-20T12:00:00.000Z',
    decidedAt: null,
    version: 1,
  });
});

it('filters by status, mentor and career', async () => {
  const { useCase } = await setup();
  const approved = await useCase.execute({ status: 'approved', limit: 20 });
  expect(approved.items.map((item) => item.id)).toEqual(['t2']);
  const byMentor = await useCase.execute({ mentorId: 'm1', limit: 20 });
  expect(byMentor.items.map((item) => item.id)).toEqual(['t3', 't1']);
  const byCareer = await useCase.execute({ careerId: 'eixo-prova', limit: 20 });
  expect(byCareer.items.map((item) => item.id)).toEqual(['t4', 't3']);
});

it('pages without repeating or skipping rows with the same date', async () => {
  const { useCase } = await setup();
  const first = await useCase.execute({ limit: 2 });
  expect(first.items.map((item) => item.id)).toEqual(['t4', 't2']);
  expect(first.nextCursor).not.toBeNull();
  const second = await useCase.execute({ limit: 2, cursor: first.nextCursor ?? '' });
  expect(second.items.map((item) => item.id)).toEqual(['t3', 't1']);
  expect(second.nextCursor).toBeNull();
});

it('refuses a cursor from another filter or a malformed one', async () => {
  const { useCase } = await setup();
  const page = await useCase.execute({ status: 'review', limit: 1 });
  const cursor = page.nextCursor ?? '';
  await expect(useCase.execute({ limit: 1, cursor })).rejects.toMatchObject({
    status: 422,
    code: 'invalid_query',
  });
  await expect(
    useCase.execute({ status: 'review', mentorId: 'm1', limit: 1, cursor }),
  ).rejects.toMatchObject({ code: 'invalid_query' });
  await expect(useCase.execute({ limit: 1, cursor: 'xxxx' })).rejects.toMatchObject({
    code: 'invalid_query',
  });
});
