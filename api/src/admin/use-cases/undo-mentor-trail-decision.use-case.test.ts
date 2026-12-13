import { adminMentorshipKit } from '../../../test/admin-setup';
import { testDecisionActor } from '../../../test/mentorship-setup';
import { UndoMentorTrailDecisionUseCase } from './undo-mentor-trail-decision.use-case';

async function setup() {
  const kit = adminMentorshipKit();
  await kit.addActor();
  await kit.trails.create(null, {
    id: 't1',
    mentorId: 'm1',
    name: 'Trilha',
    careerId: 'eixo-perfil',
    steps: ['A'],
    submittedAt: kit.clock.now(),
  });
  const decided = await kit.database.transaction((tx) =>
    kit.trailDecisions.decideTrail(
      tx,
      {
        trailId: 't1',
        decision: 'refused',
        message: 'Fora do escopo da carreira',
        version: 1,
        actor: testDecisionActor,
      },
      kit.clock.now(),
    ),
  );
  const useCase = new UndoMentorTrailDecisionUseCase(
    kit.database,
    kit.clock,
    kit.trailDecisions,
    kit.catalogDrafts,
    kit.trailDetails,
    kit.idempotencyLedger,
  );
  const run = (version: number, decisionId = decided.decision.id, key = 'undo-key-0001') =>
    useCase.execute({
      trailId: 't1',
      body: { decisionId, version },
      idempotencyKey: key,
      actor: testDecisionActor,
    });
  return { ...kit, decided, run };
}

it('puts the proposal back in review and answers the updated detail', async () => {
  const { run, notifications, decided } = await setup();
  const detail = await run(2);
  expect(detail).toMatchObject({ status: 'review', decidedAt: null, version: 3, undo: null });
  expect(detail.decisions.map((entry) => entry.decision)).toEqual(['undo', 'refused']);
  expect(notifications.notifications.rows).toHaveLength(2);
  expect(detail.decisions[1]?.id).toBe(decided.decision.id);
});

it('replays the stored answer for the same key', async () => {
  const { run, trailDecisionRows } = await setup();
  const first = await run(2);
  const second = await run(2);
  expect(second).toEqual(first);
  expect(trailDecisionRows.rows).toHaveLength(2);
});

it('answers the undo errors', async () => {
  const { run, clock } = await setup();
  await expect(run(1, undefined, 'undo-key-0002')).rejects.toMatchObject({
    code: 'stale_version',
  });
  await expect(run(2, 'ghost', 'undo-key-0003')).rejects.toMatchObject({
    code: 'decision_not_found',
  });
  clock.advance(10 * 60_000 + 1);
  await expect(run(2, undefined, 'undo-key-0004')).rejects.toMatchObject({
    status: 409,
    code: 'undo_expired',
  });
});

it('refuses to undo once the proposal was converted into a draft', async () => {
  const { run, catalogDraftRows, clock } = await setup();
  await catalogDraftRows.insert(null, {
    id: 'draft-1',
    careerId: 'eixo-perfil',
    basedOnRevisionId: null,
    sourceMentorTrailId: 't1',
    content: {},
    createdBy: 'staff-1',
    at: clock.now(),
  });
  await expect(run(2, undefined, 'undo-key-0005')).rejects.toMatchObject({
    status: 409,
    code: 'undo_not_applicable',
  });
});
