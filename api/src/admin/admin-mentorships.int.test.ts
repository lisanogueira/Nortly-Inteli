import { createTestApp, type TestApp } from '../../test/app';
import { seedTestCatalog } from '../../test/catalog';
import { applyAsCandidate, decideAs, setMentorshipDates } from '../../test/mentorship';
import { markClosed } from '../../test/social';
import { founderAgent, reviewerAgent, type StaffAgent } from '../../test/staff';
import { mentorshipDetailSchema, mentorshipListSchema } from './dtos/admin-mentorship.dto';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

const friday = new Date('2026-10-23T21:00:00.000Z');

async function list(reviewer: StaffAgent, query: string) {
  const res = await reviewer.agent.get(`/admin/mentorships${query}`).expect(200);
  return mentorshipListSchema.parse(res.body);
}

it('pages pending requests by due date without repeating or skipping equal dates', async () => {
  const reviewer = await reviewerAgent(testApp);
  const early = await applyAsCandidate(testApp, { name: 'Primeira' });
  await setMentorshipDates(testApp, early.id, { submittedAt: new Date('2026-10-20T12:00:00Z') });
  const tied = [];
  for (const name of ['Bia', 'Caio', 'Duda']) {
    const user = await applyAsCandidate(testApp, { name });
    await setMentorshipDates(testApp, user.id, { submittedAt: friday });
    tied.push(user.id);
  }
  const closed = await applyAsCandidate(testApp, { name: 'Fechada' });
  await markClosed(testApp, closed.id);
  const first = await list(reviewer, '?status=pending&limit=2');
  const second = await list(reviewer, `?status=pending&limit=2&cursor=${first.nextCursor ?? ''}`);
  expect(second.nextCursor).toBeNull();
  const ids = [...first.items, ...second.items].map((item) => item.userId);
  expect(ids).toEqual([early.id, ...tied.sort()]);
  expect(first.items[0]).toMatchObject({
    name: 'Primeira',
    status: 'pending',
    dueAt: '2026-10-27T12:00:00.000Z',
    decidedAt: null,
    version: 1,
  });
});

it('orders decided requests by decision date and searches by name or e-mail', async () => {
  const reviewer = await reviewerAgent(testApp);
  const older = await applyAsCandidate(testApp, { name: 'Ana Souza' });
  await decideAs(testApp, older.id, 'refused', new Date('2026-10-20T12:00:00Z'));
  const newer = await applyAsCandidate(testApp, { name: 'Bruno', email: 'bruno@exemplo.dev' });
  await decideAs(testApp, newer.id, 'refused', new Date('2026-10-22T12:00:00Z'));
  const refused = await list(reviewer, '?status=refused');
  expect(refused.items.map((item) => item.userId)).toEqual([newer.id, older.id]);
  expect(refused.items[0]).toMatchObject({ dueAt: null, decidedAt: '2026-10-22T12:00:00.000Z' });
  const byName = await list(reviewer, '?q=souza');
  expect(byName.items.map((item) => item.userId)).toEqual([older.id]);
  const byEmail = await list(reviewer, '?q=EXEMPLO.DEV');
  expect(byEmail.items.map((item) => item.userId)).toEqual([newer.id]);
});

it('rejects an invalid query or cursor with invalid_query', async () => {
  const founder = await founderAgent(testApp);
  const tooMany = await founder.agent.get('/admin/mentorships?limit=51').expect(422);
  expect(tooMany.body).toMatchObject({ code: 'invalid_query' });
  const status = await founder.agent.get('/admin/mentorships?status=maybe').expect(422);
  expect(status.body).toMatchObject({ code: 'invalid_query' });
  const cursor = await founder.agent.get('/admin/mentorships?cursor=nope').expect(422);
  expect(cursor.body).toMatchObject({ code: 'invalid_query' });
});

it('asks for an admin session', async () => {
  const res = await testApp.request().get('/admin/mentorships').expect(401);
  expect(res.body).toMatchObject({ code: 'admin_session_expired' });
});

const listItemKeys = [
  'userId',
  'name',
  'email',
  'jobTitle',
  'status',
  'submittedAt',
  'dueAt',
  'decidedAt',
  'version',
];
const detailKeys = [
  ...listItemKeys,
  'linkedinUrl',
  'reason',
  'applications',
  'decisions',
  'undo',
  'retryAvailableAt',
];

it('shows the detail with the contract keys, history, actor names and the undo window', async () => {
  const reviewer = await reviewerAgent(testApp, { name: 'Rita' });
  const user = await applyAsCandidate(testApp, { name: 'Ana' });
  const decisionId = await decideAs(testApp, user.id, 'verified', new Date(), reviewer.member.id);
  const res = await reviewer.agent.get(`/admin/mentorships/${user.id}`).expect(200);
  expect(Object.keys(res.body as object).sort()).toEqual([...detailKeys].sort());
  const detail = mentorshipDetailSchema.parse(res.body);
  expect(detail).toMatchObject({
    userId: user.id,
    name: 'Ana',
    status: 'verified',
    version: 2,
    dueAt: null,
    linkedinUrl: 'linkedin.com/in/ana-souza',
    reason: 'Quero ajudar quem começa.',
    retryAvailableAt: null,
    undo: { decisionId },
  });
  expect(detail.applications).toEqual([
    expect.objectContaining({ status: 'verified', decidedAt: detail.decidedAt }),
  ]);
  expect(detail.decisions).toEqual([
    expect.objectContaining({
      id: decisionId,
      decision: 'verified',
      actor: { id: reviewer.member.id, name: 'Rita' },
      checklist: { linkedinMatches: true, roleConfirmed: true, motivationAdequate: true },
    }),
  ]);
});

it('answers 404 mentorship_not_found for an unknown or closed candidate', async () => {
  const reviewer = await reviewerAgent(testApp);
  const missing = await reviewer.agent.get('/admin/mentorships/ghost').expect(404);
  expect(missing.body).toMatchObject({ code: 'mentorship_not_found' });
  const closed = await applyAsCandidate(testApp);
  await markClosed(testApp, closed.id);
  await reviewer.agent.get(`/admin/mentorships/${closed.id}`).expect(404);
});
