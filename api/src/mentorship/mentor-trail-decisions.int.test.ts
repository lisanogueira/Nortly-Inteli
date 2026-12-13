import { createTestApp, type TestApp } from '../../test/app';
import { seedTestCatalog } from '../../test/catalog';
import { decideTrailAs, submitTrailAs, verifiedMentor } from '../../test/mentor-trails';
import { testDecisionActor } from '../../test/mentorship-setup';
import { DatabaseService } from '../database/database.service';
import { MentorTrailDecisions, type TrailDecisionInput } from './mentor-trail-decisions';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

function decide(input: TrailDecisionInput) {
  const nest = testApp.app;
  return nest
    .get(DatabaseService)
    .transaction((tx) => nest.get(MentorTrailDecisions).decideTrail(tx, input, new Date()));
}

function rows(trailId: string, mentorId: string) {
  return testApp.app.get(DatabaseService).transaction(async (tx) => ({
    trail: await tx.mentorTrail.findUniqueOrThrow({ where: { id: trailId } }),
    decisions: await tx.mentorTrailDecision.findMany({
      where: { trailId },
      orderBy: { decidedAt: 'asc' },
    }),
    audits: await tx.auditEvent.findMany({ where: { targetId: trailId }, orderBy: { at: 'asc' } }),
    notifications: await tx.notification.findMany({ where: { userId: mentorId } }),
  }));
}

const message = 'Faltou detalhar a etapa de filas';

it('records the decision, the audit event and the mentorship notification', async () => {
  const mentor = await verifiedMentor(testApp);
  const trailId = await submitTrailAs(testApp, mentor.id);
  await decide({
    trailId,
    decision: 'adjust',
    message,
    version: 1,
    actor: testDecisionActor,
  });
  const stored = await rows(trailId, mentor.id);
  expect(stored.trail).toMatchObject({ status: 'adjust', version: 2 });
  expect(stored.decisions).toEqual([
    expect.objectContaining({ decision: 'adjust', message, resultingVersion: 2 }),
  ]);
  expect(stored.audits).toEqual([
    expect.objectContaining({
      action: 'mentor_trail.decided',
      targetType: 'mentor_trail',
      before: { status: 'review', version: 1 },
      after: { status: 'adjust', version: 2 },
    }),
  ]);
  expect(stored.notifications.filter((row) => row.dedupeKey.startsWith('mentor-trail'))).toEqual([
    expect.objectContaining({ kind: 'mentorship', actorId: null }),
  ]);
});

it('lets only one of two concurrent decisions win', async () => {
  const mentor = await verifiedMentor(testApp);
  const trailId = await submitTrailAs(testApp, mentor.id);
  const base = { trailId, version: 1, actor: testDecisionActor };
  const results = await Promise.allSettled([
    decide({ ...base, decision: 'approved', message: null }),
    decide({ ...base, decision: 'refused', message }),
  ]);
  expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
  const failure = results.find((result) => result.status === 'rejected');
  expect(failure?.reason).toMatchObject({ status: 409 });
  const stored = await rows(trailId, mentor.id);
  expect(stored.decisions).toHaveLength(1);
  expect(stored.trail.version).toBe(2);
});

it('keeps the previous proposal when the mentor resubmits after adjust', async () => {
  const mentor = await verifiedMentor(testApp);
  const first = await submitTrailAs(testApp, mentor.id);
  await decideTrailAs(testApp, first, 'adjust');
  const second = await submitTrailAs(testApp, mentor.id, { name: 'Segunda versão' });
  expect(second).not.toBe(first);
  const stored = await testApp.app
    .get(DatabaseService)
    .transaction((tx) => tx.mentorTrail.findMany({ where: { mentorId: mentor.id } }));
  expect(stored.map((row) => [row.id, row.status]).sort()).toEqual(
    [
      [first, 'adjust'],
      [second, 'review'],
    ].sort(),
  );
});

it('undoes a decision back to review and links the compensation', async () => {
  const mentor = await verifiedMentor(testApp);
  const trailId = await submitTrailAs(testApp, mentor.id);
  const decisionId = await decideTrailAs(testApp, trailId, 'refused');
  const nest = testApp.app;
  await nest
    .get(DatabaseService)
    .transaction((tx) =>
      nest
        .get(MentorTrailDecisions)
        .undoTrail(tx, { trailId, decisionId, version: 2, actor: testDecisionActor }, new Date()),
    );
  const stored = await rows(trailId, mentor.id);
  expect(stored.trail).toMatchObject({ status: 'review', decidedAt: null, version: 3 });
  expect(stored.decisions.map((row) => [row.decision, row.compensatesId])).toEqual([
    ['refused', null],
    ['undo', decisionId],
  ]);
});
