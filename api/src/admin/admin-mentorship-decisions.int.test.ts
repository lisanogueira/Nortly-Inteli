import { createTestApp, type TestApp } from '../../test/app';
import { seedTestCatalog } from '../../test/catalog';
import { reviewerAgent, staffAuditActions, type StaffAgent } from '../../test/staff';
import { onboardedAgent } from '../../test/trail';
import { mentorListSchema } from '../community/dtos/people.dto';
import { DatabaseService } from '../database/database.service';
import { mentorshipStateSchema } from '../mentorship/dtos/mentorship.dto';
import { mentorshipDetailSchema } from './dtos/admin-mentorship.dto';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

const application = {
  linkedinUrl: 'linkedin.com/in/ana-souza',
  jobTitle: 'Analista',
  reason: 'Quero ajudar quem começa.',
  consent: true,
};

const approval = {
  decision: 'verified',
  checklist: { linkedinMatches: true, roleConfirmed: true, motivationAdequate: false },
  version: 1,
};

async function candidate() {
  const student = await onboardedAgent(testApp, { name: 'Ana' });
  await student.agent.post('/mentorship/application').send(application).expect(201);
  return student;
}

function decide(reviewer: StaffAgent, userId: string, key: string, body: object = approval) {
  return reviewer
    .mutate('post', `/admin/mentorships/${userId}/decision`)
    .set('Idempotency-Key', key)
    .send(body);
}

function mentorshipNotices(userId: string) {
  return testApp.app
    .get(DatabaseService)
    .transaction((tx) => tx.notification.findMany({ where: { userId, kind: 'mentorship' } }));
}

it('lets only one of two simultaneous decisions on the same version through', async () => {
  const { user } = await candidate();
  const first = await reviewerAgent(testApp);
  const second = await reviewerAgent(testApp);
  const responses = await Promise.all([
    decide(first, user.id, 'concurrent-a'),
    decide(second, user.id, 'concurrent-b', {
      decision: 'refused',
      reason: 'Perfil sem experiência na área',
      version: 1,
    }),
  ]);
  expect(responses.map((res) => res.status).sort()).toEqual([200, 409]);
  const conflict = responses.find((res) => res.status === 409);
  const conflictBody: unknown = conflict?.body;
  expect(['stale_version', 'not_pending']).toContain(
    typeof conflictBody === 'object' && conflictBody !== null && 'code' in conflictBody
      ? conflictBody.code
      : null,
  );
  expect(await staffAuditActions(testApp, user.id)).toEqual(['mentorship.decided']);
});

it('replays the same key and body with the same answer and a single event', async () => {
  const { user } = await candidate();
  const reviewer = await reviewerAgent(testApp, { name: 'Rita' });
  const first = await decide(reviewer, user.id, 'replay-key-1').expect(200);
  const again = await decide(reviewer, user.id, 'replay-key-1').expect(200);
  expect(again.body).toEqual(first.body);
  const detail = mentorshipDetailSchema.parse(first.body);
  expect(detail).toMatchObject({ status: 'verified', version: 2 });
  expect(detail.decisions[0]?.actor).toEqual({ id: reviewer.member.id, name: 'Rita' });
  expect(await staffAuditActions(testApp, user.id)).toEqual(['mentorship.decided']);
  expect(await mentorshipNotices(user.id)).toHaveLength(1);
  const conflict = await decide(reviewer, user.id, 'replay-key-1', {
    ...approval,
    checklist: { ...approval.checklist, motivationAdequate: true },
  }).expect(409);
  expect(conflict.body).toMatchObject({ code: 'idempotency_conflict' });
});

it('shows the badge and the directory entry to students right after approval', async () => {
  const { agent, user } = await candidate();
  const reviewer = await reviewerAgent(testApp);
  const peer = await onboardedAgent(testApp, { name: 'Bia' });
  await decide(reviewer, user.id, 'approve-key-1').expect(200);
  const state = mentorshipStateSchema.parse((await agent.get('/mentorship').expect(200)).body);
  expect(state.status).toBe('verified');
  const directory = mentorListSchema.parse(
    (await peer.agent.get('/community/mentors').expect(200)).body,
  );
  expect(directory.mentors.map((mentor) => mentor.id)).toContain(user.id);
  expect(await mentorshipNotices(user.id)).toEqual([
    expect.objectContaining({ userId: user.id, kind: 'mentorship' }),
  ]);
});

it('validates the idempotency key and the decision body', async () => {
  const { user } = await candidate();
  const reviewer = await reviewerAgent(testApp);
  const missing = await reviewer
    .mutate('post', `/admin/mentorships/${user.id}/decision`)
    .send(approval)
    .expect(422);
  expect(missing.body).toMatchObject({ code: 'invalid_idempotency_key' });
  await decide(reviewer, user.id, 'short').expect(422);
  const unchecked = await decide(reviewer, user.id, 'invalid-body-1', {
    ...approval,
    checklist: { ...approval.checklist, roleConfirmed: false },
  }).expect(422);
  expect(unchecked.body).toMatchObject({ code: 'invalid_body' });
  const shortReason = await decide(reviewer, user.id, 'invalid-body-2', {
    decision: 'refused',
    reason: 'curto',
    version: 1,
  }).expect(422);
  expect(shortReason.body).toMatchObject({ code: 'invalid_body' });
  const stale = await decide(reviewer, user.id, 'stale-key-01', { ...approval, version: 5 }).expect(
    409,
  );
  expect(stale.body).toMatchObject({
    code: 'stale_version',
    details: { currentVersion: 1, status: 'pending' },
  });
});

function undo(reviewer: StaffAgent, userId: string, key: string, body: object) {
  return reviewer
    .mutate('post', `/admin/mentorships/${userId}/decision/undo`)
    .set('Idempotency-Key', key)
    .send(body);
}

async function backdateDecision(decisionId: string, minutes: number) {
  await testApp.app.get(DatabaseService).transaction((tx) =>
    tx.mentorshipDecision.update({
      where: { id: decisionId },
      data: { decidedAt: new Date(Date.now() - minutes * 60_000) },
    }),
  );
}

it('undoes a decision within ten minutes back to pending with a second notice', async () => {
  const { user } = await candidate();
  const reviewer = await reviewerAgent(testApp);
  const decided = mentorshipDetailSchema.parse(
    (await decide(reviewer, user.id, 'undo-decide-1').expect(200)).body,
  );
  const decisionId = decided.undo?.decisionId ?? '';
  await backdateDecision(decisionId, 9);
  const undone = mentorshipDetailSchema.parse(
    (
      await undo(reviewer, user.id, 'undo-undo-01', {
        decisionId,
        version: decided.version,
      }).expect(200)
    ).body,
  );
  expect(undone).toMatchObject({ status: 'pending', version: 3, undo: null, decidedAt: null });
  expect(undone.decisions[0]).toMatchObject({ decision: 'undo' });
  expect(await staffAuditActions(testApp, user.id)).toEqual([
    'mentorship.decided',
    'mentorship.decision_undone',
  ]);
  expect(await mentorshipNotices(user.id)).toHaveLength(2);
});

it('answers undo_expired once the decision is older than ten minutes', async () => {
  const { user } = await candidate();
  const reviewer = await reviewerAgent(testApp);
  const decided = mentorshipDetailSchema.parse(
    (await decide(reviewer, user.id, 'undo-decide-2').expect(200)).body,
  );
  const decisionId = decided.undo?.decisionId ?? '';
  await backdateDecision(decisionId, 11);
  const res = await undo(reviewer, user.id, 'undo-undo-02', {
    decisionId,
    version: decided.version,
  }).expect(409);
  expect(res.body).toMatchObject({ code: 'undo_expired' });
  const missingKey = await reviewer
    .mutate('post', `/admin/mentorships/${user.id}/decision/undo`)
    .send({ decisionId, version: decided.version })
    .expect(422);
  expect(missingKey.body).toMatchObject({ code: 'invalid_idempotency_key' });
});
