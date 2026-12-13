import { mentorshipKit } from '../../test/mentorship-setup';
import type { TrailDecisionInput } from './mentor-trail-decisions';

const actor = { id: 'staff-1', role: 'reviewer', requestId: 'req-1' };
const message = 'Faltou detalhar a etapa de filas';

async function reviewKit() {
  const kit = mentorshipKit();
  await kit.trails.create(null, {
    id: 't1',
    mentorId: 'u1',
    name: 'Trilha',
    careerId: 'eixo-perfil',
    steps: ['A', 'B'],
    submittedAt: kit.clock.now(),
  });
  return kit;
}

function decision(overrides: Partial<TrailDecisionInput> = {}): TrailDecisionInput {
  return {
    trailId: 't1',
    decision: 'adjust',
    message,
    version: 1,
    actor,
    ...overrides,
  };
}

it('records the decision with message, audit and notice', async () => {
  const { trailDecisions, database, clock, trailDecisionRows, audits, notifications } =
    await reviewKit();
  const outcome = await database.transaction((tx) =>
    trailDecisions.decideTrail(tx, decision(), clock.now()),
  );
  expect(outcome.trail).toMatchObject({ status: 'adjust', version: 2, decidedAt: clock.now() });
  expect(outcome.decision).toMatchObject({
    trailId: 't1',
    decision: 'adjust',
    message,
    actorId: 'staff-1',
    resultingVersion: 2,
    compensatesId: null,
  });
  expect(trailDecisionRows.rows).toHaveLength(1);
  expect(audits.events).toEqual([
    expect.objectContaining({
      actorId: 'staff-1',
      actorRole: 'reviewer',
      action: 'mentor_trail.decided',
      targetType: 'mentor_trail',
      targetId: 't1',
      reason: message,
      before: { status: 'review', version: 1 },
      after: { status: 'adjust', version: 2 },
      requestId: 'req-1',
    }),
  ]);
  expect(notifications.notifications.rows).toEqual([
    expect.objectContaining({
      userId: 'u1',
      kind: 'mentorship',
      actorId: null,
      dedupeKey: `mentor-trail-decision:${outcome.decision.id}`,
    }),
  ]);
});

it('approves without a message', async () => {
  const { trailDecisions, database, clock } = await reviewKit();
  const outcome = await database.transaction((tx) =>
    trailDecisions.decideTrail(tx, decision({ decision: 'approved', message: null }), clock.now()),
  );
  expect(outcome.trail.status).toBe('approved');
  expect(outcome.decision.message).toBeNull();
});

it('asks for a message of 8 to 1000 characters on adjust and refused', async () => {
  const { trailDecisions, database, clock, trailDecisionRows } = await reviewKit();
  const decide = (input: TrailDecisionInput) =>
    database.transaction((tx) => trailDecisions.decideTrail(tx, input, clock.now()));
  await expect(decide(decision({ message: null }))).rejects.toMatchObject({
    status: 422,
    code: 'invalid_body',
  });
  await expect(decide(decision({ decision: 'refused', message: 'curto' }))).rejects.toMatchObject({
    status: 422,
  });
  await expect(decide(decision({ message: 'x'.repeat(1001) }))).rejects.toMatchObject({
    status: 422,
  });
  await expect(decide(decision({ decision: 'approved', message: 'curto' }))).rejects.toMatchObject({
    status: 422,
  });
  expect(trailDecisionRows.rows).toEqual([]);
});

it('answers stale_version, not_in_review and trail_not_found', async () => {
  const { trailDecisions, database, clock } = await reviewKit();
  const decide = (input: TrailDecisionInput) =>
    database.transaction((tx) => trailDecisions.decideTrail(tx, input, clock.now()));
  await expect(decide(decision({ version: 7 }))).rejects.toMatchObject({
    status: 409,
    code: 'stale_version',
    details: { currentVersion: 1, status: 'review' },
  });
  await decide(decision());
  await expect(decide(decision({ version: 2 }))).rejects.toMatchObject({
    status: 409,
    code: 'not_in_review',
  });
  await expect(decide(decision({ version: 1 }))).rejects.toMatchObject({
    code: 'stale_version',
    details: { currentVersion: 2, status: 'adjust' },
  });
  await expect(decide(decision({ trailId: 'ghost' }))).rejects.toMatchObject({
    code: 'trail_not_found',
  });
});

it('undoes a decision inside the window back to review', async () => {
  const { trailDecisions, database, clock, trailDecisionRows, audits, notifications, trails } =
    await reviewKit();
  const decided = await database.transaction((tx) =>
    trailDecisions.decideTrail(tx, decision(), clock.now()),
  );
  clock.advance(9 * 60_000);
  const undone = await database.transaction((tx) =>
    trailDecisions.undoTrail(
      tx,
      { trailId: 't1', decisionId: decided.decision.id, version: 2, actor },
      clock.now(),
    ),
  );
  expect(undone.trail).toMatchObject({ status: 'review', decidedAt: null, version: 3 });
  expect(undone.decision).toMatchObject({
    decision: 'undo',
    compensatesId: decided.decision.id,
    resultingVersion: 3,
  });
  expect(trailDecisionRows.rows).toHaveLength(2);
  expect(audits.actions()).toEqual(['mentor_trail.decided', 'mentor_trail.decision_undone']);
  expect(notifications.notifications.rows.map((row) => row.title)).toContain(
    'Sua proposta de trilha voltou para análise',
  );
  expect(trails.trails[0]?.status).toBe('review');
});

it('refuses to undo once the version moved or the decision is unknown', async () => {
  const { trailDecisions, database, clock } = await reviewKit();
  const decided = await database.transaction((tx) =>
    trailDecisions.decideTrail(tx, decision(), clock.now()),
  );
  const undo = (version: number, decisionId = decided.decision.id) =>
    database.transaction((tx) =>
      trailDecisions.undoTrail(tx, { trailId: 't1', decisionId, version, actor }, clock.now()),
    );
  await expect(undo(1)).rejects.toMatchObject({ code: 'stale_version' });
  await expect(undo(2, 'ghost')).rejects.toMatchObject({ code: 'decision_not_found' });
  const undone = await undo(2);
  await expect(undo(3)).rejects.toMatchObject({ status: 409, code: 'undo_not_applicable' });
  await expect(undo(3, undone.decision.id)).rejects.toMatchObject({
    code: 'undo_not_applicable',
  });
});

it('refuses to undo after the window', async () => {
  const { trailDecisions, database, clock } = await reviewKit();
  const decided = await database.transaction((tx) =>
    trailDecisions.decideTrail(tx, decision(), clock.now()),
  );
  clock.advance(10 * 60_000 + 1);
  await expect(
    database.transaction((tx) =>
      trailDecisions.undoTrail(
        tx,
        { trailId: 't1', decisionId: decided.decision.id, version: 2, actor },
        clock.now(),
      ),
    ),
  ).rejects.toMatchObject({ status: 409, code: 'undo_expired' });
});

it('refuses to undo after the mentor sent a new proposal', async () => {
  const { trailDecisions, database, clock, trails } = await reviewKit();
  const decided = await database.transaction((tx) =>
    trailDecisions.decideTrail(tx, decision(), clock.now()),
  );
  clock.advance(60_000);
  await trails.create(null, {
    id: 't2',
    mentorId: 'u1',
    name: 'Trilha 2',
    careerId: 'eixo-perfil',
    steps: ['A'],
    submittedAt: clock.now(),
  });
  await expect(
    database.transaction((tx) =>
      trailDecisions.undoTrail(
        tx,
        { trailId: 't1', decisionId: decided.decision.id, version: 2, actor },
        clock.now(),
      ),
    ),
  ).rejects.toMatchObject({ status: 409, code: 'undo_not_applicable' });
});
