import { adminMentorshipKit } from '../../../test/admin-setup';
import { GetMentorshipDetailUseCase } from './get-mentorship.use-case';

function setup() {
  const kit = adminMentorshipKit();
  return { ...kit, useCase: new GetMentorshipDetailUseCase(kit.database, kit.clock, kit.details) };
}

const minute = 60_000;

it('shows a pending request with the previous applications and decisions', async () => {
  const { useCase, clock, submit, decide, addActor, mentorships } = setup();
  await addActor('Rita');
  const firstAt = new Date(clock.now().getTime() - 10 * 86_400_000);
  await submit('u1', firstAt);
  const refusalId = await decide('u1', 'refused', new Date(firstAt.getTime() + minute));
  await submit('u1');
  mentorships.people.set('u1', { name: 'Ana', email: 'ana@nortly.dev' });
  const detail = await useCase.execute('u1');
  expect(detail).toMatchObject({
    userId: 'u1',
    name: 'Ana',
    email: 'ana@nortly.dev',
    status: 'pending',
    version: 3,
    dueAt: '2026-10-28T15:00:00.000Z',
    decidedAt: null,
    linkedinUrl: 'linkedin.com/in/ana-souza',
    reason: 'Quero ajudar quem começa.',
    undo: null,
    retryAvailableAt: null,
  });
  expect(detail.applications.map((entry) => entry.status)).toEqual(['pending', 'refused']);
  expect(detail.decisions).toEqual([
    {
      id: refusalId,
      decision: 'refused',
      reason: 'Perfil sem experiência na área',
      checklist: null,
      actor: { id: 'staff-reviewer', name: 'Rita' },
      decidedAt: new Date(firstAt.getTime() + minute).toISOString(),
    },
  ]);
});

it('offers the undo of the latest decision for ten minutes', async () => {
  const { useCase, clock, submit, decide } = setup();
  await submit('u1');
  const decidedAt = clock.now();
  const decisionId = await decide('u1', 'verified', decidedAt);
  clock.advance(10 * minute);
  const within = await useCase.execute('u1');
  expect(within.undo).toEqual({
    decisionId,
    until: new Date(decidedAt.getTime() + 10 * minute).toISOString(),
  });
  expect(within.decisions[0]?.actor).toEqual({ id: 'staff-reviewer', name: null });
  clock.advance(1);
  expect((await useCase.execute('u1')).undo).toBeNull();
});

it('tells when a refused candidate may apply again', async () => {
  const { useCase, clock, submit, decide } = setup();
  await submit('u1');
  await decide('u1', 'refused');
  const detail = await useCase.execute('u1');
  expect(detail.retryAvailableAt).toBe(
    new Date(clock.now().getTime() + 7 * 86_400_000).toISOString(),
  );
  expect(detail.dueAt).toBeNull();
});

it('answers 404 for an unknown or closed account', async () => {
  const { useCase, submit, mentorships } = setup();
  await expect(useCase.execute('ghost')).rejects.toMatchObject({
    status: 404,
    code: 'mentorship_not_found',
  });
  await submit('u1');
  mentorships.closed.add('u1');
  await expect(useCase.execute('u1')).rejects.toMatchObject({ code: 'mentorship_not_found' });
});
