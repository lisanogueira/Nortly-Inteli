import { application, mentorshipKit } from '../../test/mentorship-setup';
import type { ApplicationDecisionInput } from './mentorship-decisions';

const at = new Date('2026-10-21T15:00:00Z');
const actor = { id: 'staff-1', role: 'reviewer', requestId: 'req-1' };
const checklist = { linkedinMatches: true, roleConfirmed: true, motivationAdequate: false };

async function pendingKit() {
  const kit = mentorshipKit();
  await kit.mentorships.submitApplication(null, {
    id: 'app-1',
    userId: 'u1',
    jobTitle: application.jobTitle,
    reason: application.reason,
    linkedinUrl: application.linkedinUrl,
    submittedAt: kit.clock.now(),
  });
  return kit;
}

function verify(overrides: Partial<ApplicationDecisionInput> = {}): ApplicationDecisionInput {
  return {
    userId: 'u1',
    decision: 'verified',
    reason: null,
    checklist,
    version: 1,
    actor,
    ...overrides,
  };
}

it('verifies a pending application with the checklist, audit and notice', async () => {
  const { decisions, database, clock, mentorships, decisionRows, audits, notifications } =
    await pendingKit();
  const outcome = await database.transaction((tx) =>
    decisions.decideApplication(tx, verify(), clock.now()),
  );
  expect(outcome.mentorship).toMatchObject({ status: 'verified', version: 2 });
  expect(outcome.decision).toMatchObject({
    applicationId: 'app-1',
    decision: 'verified',
    checklist,
    actorId: 'staff-1',
    resultingVersion: 2,
    compensatesId: null,
  });
  expect(mentorships.applications.get('app-1')).toMatchObject({
    status: 'verified',
    decidedAt: clock.now(),
  });
  expect(decisionRows.rows).toHaveLength(1);
  expect(audits.events).toEqual([
    expect.objectContaining({
      actorId: 'staff-1',
      actorRole: 'reviewer',
      action: 'mentorship.decided',
      targetType: 'mentorship',
      targetId: 'u1',
      before: { status: 'pending', version: 1 },
      after: { status: 'verified', version: 2 },
      requestId: 'req-1',
    }),
  ]);
  expect(notifications.notifications.rows).toEqual([
    expect.objectContaining({
      userId: 'u1',
      kind: 'mentorship',
      actorId: null,
      dedupeKey: `mentorship-decision:${outcome.decision.id}`,
    }),
  ]);
});

it('refuses with a reason and keeps it on the decision', async () => {
  const { decisions, database, clock } = await pendingKit();
  const outcome = await database.transaction((tx) =>
    decisions.decideApplication(
      tx,
      verify({ decision: 'refused', reason: 'Perfil sem experiência', checklist: null }),
      clock.now(),
    ),
  );
  expect(outcome.mentorship.status).toBe('refused');
  expect(outcome.decision).toMatchObject({ reason: 'Perfil sem experiência', checklist: null });
});

it('asks for the checklist on approval and for a reason on refusal', async () => {
  const { decisions, database, clock, decisionRows } = await pendingKit();
  const decide = (input: ApplicationDecisionInput) =>
    database.transaction((tx) => decisions.decideApplication(tx, input, clock.now()));
  await expect(
    decide(verify({ checklist: { ...checklist, roleConfirmed: false } })),
  ).rejects.toMatchObject({ status: 422, code: 'invalid_body' });
  await expect(decide(verify({ checklist: null }))).rejects.toMatchObject({ status: 422 });
  await expect(
    decide(verify({ decision: 'refused', reason: null, checklist: null })),
  ).rejects.toMatchObject({ status: 422, code: 'invalid_body' });
  await expect(
    decide(verify({ decision: 'refused', reason: 'curto', checklist: null })),
  ).rejects.toMatchObject({ status: 422 });
  expect(decisionRows.rows).toEqual([]);
});

it('answers stale_version, not_pending and mentorship_not_found', async () => {
  const { decisions, database, clock } = await pendingKit();
  const decide = (input: ApplicationDecisionInput) =>
    database.transaction((tx) => decisions.decideApplication(tx, input, clock.now()));
  await expect(decide(verify({ version: 7 }))).rejects.toMatchObject({
    status: 409,
    code: 'stale_version',
    details: { currentVersion: 1, status: 'pending' },
  });
  await decide(verify());
  await expect(decide(verify({ version: 2 }))).rejects.toMatchObject({ code: 'not_pending' });
  await expect(decide(verify({ version: 1 }))).rejects.toMatchObject({
    code: 'stale_version',
    details: { currentVersion: 2, status: 'verified' },
  });
  await expect(decide(verify({ userId: 'ghost' }))).rejects.toMatchObject({
    code: 'mentorship_not_found',
  });
});

it('undoes a decision inside the window back to pending', async () => {
  const { decisions, database, clock, decisionRows, audits, notifications } = await pendingKit();
  const decided = await database.transaction((tx) =>
    decisions.decideApplication(tx, verify(), clock.now()),
  );
  clock.advance(9 * 60_000);
  const undone = await database.transaction((tx) =>
    decisions.undoApplication(
      tx,
      { userId: 'u1', decisionId: decided.decision.id, version: 2, actor },
      clock.now(),
    ),
  );
  expect(undone.mentorship).toMatchObject({ status: 'pending', decidedAt: null, version: 3 });
  expect(undone.decision).toMatchObject({
    decision: 'undo',
    compensatesId: decided.decision.id,
    resultingVersion: 3,
    applicationId: 'app-1',
  });
  expect(decisionRows.rows).toHaveLength(2);
  expect(audits.actions()).toEqual(['mentorship.decided', 'mentorship.decision_undone']);
  expect(notifications.notifications.rows.map((row) => row.title)).toContain(
    'Sua candidatura voltou para análise',
  );
});

it('refuses to undo once the version moved', async () => {
  const { decisions, database, clock } = await pendingKit();
  const decided = await database.transaction((tx) =>
    decisions.decideApplication(tx, verify(), clock.now()),
  );
  const undo = (version: number, decisionId = decided.decision.id) =>
    database.transaction((tx) =>
      decisions.undoApplication(tx, { userId: 'u1', decisionId, version, actor }, clock.now()),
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
  const { decisions, database, clock } = await pendingKit();
  const decided = await database.transaction((tx) =>
    decisions.decideApplication(tx, verify(), clock.now()),
  );
  clock.advance(10 * 60_000 + 1);
  await expect(
    database.transaction((tx) =>
      decisions.undoApplication(
        tx,
        { userId: 'u1', decisionId: decided.decision.id, version: 2, actor },
        clock.now(),
      ),
    ),
  ).rejects.toMatchObject({ status: 409, code: 'undo_expired' });
});

it('lists what waits for a decision', async () => {
  const { decisions, database, trails } = await pendingKit();
  await trails.create(null, {
    id: 't1',
    mentorId: 'u1',
    name: 'Trilha',
    careerId: 'eixo-perfil',
    steps: ['A'],
    submittedAt: at,
  });
  const pending = await database.transaction((tx) => decisions.pending(tx));
  expect(pending.mentorships.map((entry) => entry.userId)).toEqual(['u1']);
  expect(pending.trails.map((entry) => entry.id)).toEqual(['t1']);
});
