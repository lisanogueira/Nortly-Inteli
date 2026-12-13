import { createTestApp, type TestApp } from '../../test/app';
import { seedTestCatalog } from '../../test/catalog';
import { application } from '../../test/mentorship-setup';
import { createUser } from '../../test/session';
import { minutesBefore } from '../../test/staff';
import { DatabaseService } from '../database/database.service';
import { MentorshipDecisions, type ApplicationDecisionInput } from './mentorship-decisions';
import { ApplyMentorshipUseCase } from './use-cases/apply-mentorship.use-case';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

const actor = { id: 'staff-1', role: 'reviewer', requestId: 'req-1' };
const checklist = { linkedinMatches: true, roleConfirmed: true, motivationAdequate: true };

async function applicant(): Promise<string> {
  const user = await createUser(testApp);
  await testApp.app.get(ApplyMentorshipUseCase).execute(user.id, application);
  return user.id;
}

function decide(input: ApplicationDecisionInput) {
  const nest = testApp.app;
  return nest
    .get(DatabaseService)
    .transaction((tx) => nest.get(MentorshipDecisions).decideApplication(tx, input, new Date()));
}

function undo(userId: string, decisionId: string, version: number) {
  const nest = testApp.app;
  return nest
    .get(DatabaseService)
    .transaction((tx) =>
      nest
        .get(MentorshipDecisions)
        .undoApplication(tx, { userId, decisionId, version, actor }, new Date()),
    );
}

function rows(userId: string) {
  return testApp.app.get(DatabaseService).transaction(async (tx) => ({
    mentorship: await tx.mentorship.findUniqueOrThrow({ where: { userId } }),
    applications: await tx.mentorshipApplication.findMany({ where: { userId } }),
    decisions: await tx.mentorshipDecision.findMany({
      where: { userId },
      orderBy: { decidedAt: 'asc' },
    }),
    audits: await tx.auditEvent.findMany({ where: { targetId: userId }, orderBy: { at: 'asc' } }),
    notifications: await tx.notification.findMany({ where: { userId } }),
  }));
}

it('records the decision, the audit event and the mentorship notification', async () => {
  const userId = await applicant();
  const base = { userId, reason: null, checklist, version: 1, actor };
  await decide({ ...base, decision: 'verified' });
  const stored = await rows(userId);
  expect(stored.mentorship).toMatchObject({ status: 'verified', version: 2 });
  expect(stored.applications).toEqual([
    expect.objectContaining({ id: stored.mentorship.currentApplicationId, status: 'verified' }),
  ]);
  expect(stored.decisions).toEqual([
    expect.objectContaining({ decision: 'verified', resultingVersion: 2, checklist }),
  ]);
  expect(stored.audits).toEqual([
    expect.objectContaining({
      action: 'mentorship.decided',
      before: { status: 'pending', version: 1 },
      after: { status: 'verified', version: 2 },
    }),
  ]);
  expect(stored.notifications).toEqual([
    expect.objectContaining({ kind: 'mentorship', actorId: null }),
  ]);
});

it('lets only one of two concurrent decisions win', async () => {
  const userId = await applicant();
  const base = { userId, reason: null, checklist, version: 1, actor };
  const results = await Promise.allSettled([
    decide({ ...base, decision: 'verified' }),
    decide({ ...base, decision: 'refused', reason: 'Perfil não confere', checklist: null }),
  ]);
  expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
  const rejected = results.find((result) => result.status === 'rejected');
  expect(rejected?.reason).toMatchObject({ status: 409 });
  expect((await rows(userId)).decisions).toHaveLength(1);
});

it('answers stale_version with the current version', async () => {
  const userId = await applicant();
  await expect(
    decide({ userId, decision: 'verified', reason: null, checklist, version: 4, actor }),
  ).rejects.toMatchObject({
    code: 'stale_version',
    details: { currentVersion: 1, status: 'pending' },
  });
});

it('undoes inside the window and refuses after it', async () => {
  const userId = await applicant();
  const base = { userId, reason: null, checklist, version: 1, actor };
  const first = await decide({ ...base, decision: 'verified' });
  const undone = await undo(userId, first.decision.id, 2);
  expect(undone.mentorship).toMatchObject({ status: 'pending', version: 3, decidedAt: null });
  const second = await decide({ ...base, decision: 'verified', version: 3 });
  await testApp.app.get(DatabaseService).transaction((tx) =>
    tx.mentorshipDecision.update({
      where: { id: second.decision.id },
      data: { decidedAt: minutesBefore(11) },
    }),
  );
  await expect(undo(userId, second.decision.id, 4)).rejects.toMatchObject({
    code: 'undo_expired',
  });
  const stored = await rows(userId);
  expect(stored.decisions.map((row) => row.decision).sort()).toEqual([
    'undo',
    'verified',
    'verified',
  ]);
  expect(stored.audits.map((row) => row.action)).toEqual([
    'mentorship.decided',
    'mentorship.decision_undone',
    'mentorship.decided',
  ]);
  expect(stored.notifications).toHaveLength(3);
});
