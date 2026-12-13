import { adminMentorshipKit } from '../../../test/admin-setup';
import { testDecisionActor } from '../../../test/mentorship-setup';
import { GetMentorTrailDetailUseCase } from './get-mentor-trail.use-case';

async function setup() {
  const kit = adminMentorshipKit();
  await kit.addActor();
  const submit = (id: string, mentorId = 'm1', careerId = 'eixo-perfil', at = kit.clock.now()) =>
    kit.trails.create(null, {
      id,
      mentorId,
      name: `Trilha ${id}`,
      careerId,
      steps: ['APIs', 'Filas'],
      submittedAt: at,
    });
  return {
    ...kit,
    submit,
    useCase: new GetMentorTrailDetailUseCase(kit.database, kit.clock, kit.trailDetails),
  };
}

it('shows the proposal with its steps and no history yet', async () => {
  const { useCase, submit } = await setup();
  await submit('t1');
  await expect(useCase.execute('t1')).resolves.toEqual({
    id: 't1',
    name: 'Trilha t1',
    status: 'review',
    mentor: { id: 'm1', name: 'm1' },
    career: { id: 'eixo-perfil', name: 'eixo-perfil' },
    submittedAt: '2026-10-21T15:00:00.000Z',
    decidedAt: null,
    version: 1,
    steps: ['APIs', 'Filas'],
    previous: [],
    decisions: [],
    draftId: null,
    undo: null,
  });
});

it('lists earlier proposals of the same mentor and career, newest first', async () => {
  const { useCase, submit, clock } = await setup();
  await submit('old', 'm1', 'eixo-perfil', new Date('2026-10-01T12:00:00Z'));
  await submit('older', 'm1', 'eixo-perfil', new Date('2026-09-01T12:00:00Z'));
  await submit('other-career', 'm1', 'eixo-prova', new Date('2026-10-02T12:00:00Z'));
  await submit('other-mentor', 'm2', 'eixo-perfil', new Date('2026-10-03T12:00:00Z'));
  await submit('t1', 'm1', 'eixo-perfil', clock.now());
  const detail = await useCase.execute('t1');
  expect(detail.previous.map((entry) => entry.id)).toEqual(['old', 'older']);
  expect(detail.previous[0]).toEqual({
    id: 'old',
    submittedAt: '2026-10-01T12:00:00.000Z',
    status: 'review',
  });
});

it('shows decisions with the actor name and the undo window', async () => {
  const { useCase, submit, database, clock, trailDecisions } = await setup();
  await submit('t1');
  const outcome = await database.transaction((tx) =>
    trailDecisions.decideTrail(
      tx,
      {
        trailId: 't1',
        decision: 'adjust',
        message: 'Detalhe melhor as etapas',
        version: 1,
        actor: testDecisionActor,
      },
      clock.now(),
    ),
  );
  const detail = await useCase.execute('t1');
  expect(detail).toMatchObject({ status: 'adjust', version: 2 });
  expect(detail.decisions).toEqual([
    {
      id: outcome.decision.id,
      decision: 'adjust',
      message: 'Detalhe melhor as etapas',
      actor: { id: testDecisionActor.id, name: 'Revisora' },
      decidedAt: '2026-10-21T15:00:00.000Z',
    },
  ]);
  expect(detail.undo).toEqual({
    decisionId: outcome.decision.id,
    until: '2026-10-21T15:10:00.000Z',
  });
  clock.advance(11 * 60_000);
  expect((await useCase.execute('t1')).undo).toBeNull();
});

it('hides the undo once the mentor sent a newer proposal', async () => {
  const { useCase, submit, database, clock, trailDecisions } = await setup();
  await submit('t1');
  await database.transaction((tx) =>
    trailDecisions.decideTrail(
      tx,
      {
        trailId: 't1',
        decision: 'refused',
        message: 'Fora do escopo da carreira',
        version: 1,
        actor: testDecisionActor,
      },
      clock.now(),
    ),
  );
  clock.advance(60_000);
  await submit('t2', 'm1', 'eixo-perfil', clock.now());
  expect((await useCase.execute('t1')).undo).toBeNull();
});

it('answers trail_not_found', async () => {
  const { useCase } = await setup();
  await expect(useCase.execute('ghost')).rejects.toMatchObject({
    status: 404,
    code: 'trail_not_found',
  });
});

it('shows the draft id and hides the undo after the conversion', async () => {
  const { useCase, submit, database, clock, trailDecisions, catalogDraftRows } = await setup();
  await submit('t1');
  await database.transaction((tx) =>
    trailDecisions.decideTrail(
      tx,
      {
        trailId: 't1',
        decision: 'approved',
        message: null,
        version: 1,
        actor: testDecisionActor,
      },
      clock.now(),
    ),
  );
  expect((await useCase.execute('t1')).undo).not.toBeNull();
  await catalogDraftRows.insert(null, {
    id: 'draft-9',
    careerId: 'eixo-perfil',
    basedOnRevisionId: null,
    sourceMentorTrailId: 't1',
    content: {},
    createdBy: 'staff-1',
    at: clock.now(),
  });
  const detail = await useCase.execute('t1');
  expect(detail).toMatchObject({ draftId: 'draft-9', undo: null });
});
