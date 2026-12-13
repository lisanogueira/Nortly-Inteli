import { createTestApp, type TestApp } from '../../test/app';
import { backdateCase, openCaseFor } from '../../test/cases';
import { seedTestCatalog } from '../../test/catalog';
import { founderAgent, reviewerAgent } from '../../test/staff';
import { onboardedAgent } from '../../test/trail';
import { DatabaseService } from '../database/database.service';
import { ModerationCases } from '../moderation';
import { caseDetailSchema, caseListSchema } from './dtos/admin-case.dto';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

describe('GET /admin/cases', () => {
  it('requires a staff session and refuses a student', async () => {
    await testApp.request().get('/admin/cases').expect(401);
    const ana = await onboardedAgent(testApp);
    await ana.agent.get('/admin/cases').expect(401);
  });

  it('lets reviewers and founders read the queue', async () => {
    const reviewer = await reviewerAgent(testApp);
    const founder = await founderAgent(testApp);
    await reviewer.agent.get('/admin/cases').expect(200);
    await founder.agent.get('/admin/cases').expect(200);
  });

  it('orders open cases by due date and filters the overdue ones from backdated rows', async () => {
    const reviewer = await reviewerAgent(testApp);
    const late = await openCaseFor(testApp, {
      target: { type: 'post', id: 'late' },
      authorId: 'a1',
    });
    const early = await openCaseFor(testApp, {
      target: { type: 'post', id: 'early' },
      authorId: 'a2',
    });
    const overdue = await openCaseFor(testApp, {
      target: { type: 'reply', id: 'old' },
      authorId: 'a3',
    });
    const now = Date.now();
    await backdateCase(testApp, late.id, { dueAt: new Date(now + 3 * 3_600_000) });
    await backdateCase(testApp, early.id, { dueAt: new Date(now + 1 * 3_600_000) });
    await backdateCase(testApp, overdue.id, { dueAt: new Date(now - 3_600_000) });
    const open = caseListSchema.parse(
      (await reviewer.agent.get('/admin/cases?status=open').expect(200)).body,
    );
    expect(open.items.map((item) => item.id)).toEqual([overdue.id, early.id, late.id]);
    const overdueOnly = caseListSchema.parse(
      (await reviewer.agent.get('/admin/cases?overdue=true').expect(200)).body,
    );
    expect(overdueOnly.items.map((item) => item.id)).toEqual([overdue.id]);
    const replies = caseListSchema.parse(
      (await reviewer.agent.get('/admin/cases?targetType=reply').expect(200)).body,
    );
    expect(replies.items.map((item) => item.id)).toEqual([overdue.id]);
  });

  it('pages with a cursor and rejects invalid queries and cursors', async () => {
    const reviewer = await reviewerAgent(testApp);
    for (const id of ['a', 'b', 'c']) {
      await openCaseFor(testApp, { target: { type: 'post', id }, authorId: `author-${id}` });
    }
    const first = caseListSchema.parse(
      (await reviewer.agent.get('/admin/cases?status=open&limit=2').expect(200)).body,
    );
    expect(first.items).toHaveLength(2);
    const second = caseListSchema.parse(
      (
        await reviewer.agent
          .get(`/admin/cases?status=open&limit=2&cursor=${first.nextCursor ?? ''}`)
          .expect(200)
      ).body,
    );
    expect(second.items).toHaveLength(1);
    expect(second.nextCursor).toBeNull();
    const reused = await reviewer.agent
      .get(`/admin/cases?status=resolved&cursor=${first.nextCursor ?? ''}`)
      .expect(422);
    expect(reused.body).toMatchObject({ code: 'invalid_query' });
    await reviewer.agent.get('/admin/cases?limit=0').expect(422);
    await reviewer.agent.get('/admin/cases?status=bogus').expect(422);
  });

  it('never exposes reporters', async () => {
    const reviewer = await reviewerAgent(testApp);
    await openCaseFor(testApp, { target: { type: 'post', id: 'x' }, authorId: 'a1' });
    const res = await reviewer.agent.get('/admin/cases').expect(200);
    expect(JSON.stringify(res.body)).not.toMatch(/reporter/i);
  });
});

describe('GET /admin/cases/:caseId', () => {
  it('requires a staff session', async () => {
    await testApp.request().get('/admin/cases/any').expect(401);
  });

  it('shows the case with aggregated reasons, evidence and the allowed actions', async () => {
    const reviewer = await reviewerAgent(testApp);
    const author = await onboardedAgent(testApp, { email: 'autora@nortly.dev', name: 'Autora' });
    const record = await openCaseFor(testApp, {
      target: { type: 'post', id: 'p1' },
      authorId: author.user.id,
      reason: 'offensive',
      authorName: 'Autora',
    });
    await openCaseFor(testApp, {
      target: { type: 'post', id: 'p1' },
      authorId: author.user.id,
      reason: 'offensive',
    });
    const res = await reviewer.agent.get(`/admin/cases/${record.id}`).expect(200);
    const detail = caseDetailSchema.parse(res.body);
    expect(detail).toMatchObject({
      reportCount: 2,
      topReason: 'offensive',
      reasons: { offensive: 2 },
      target: { available: true, excerpt: 'Texto denunciado', author: { name: 'Autora' } },
      allowedActions: ['ignore', 'remove', 'suspend'],
      decisions: [],
      undo: null,
    });
    expect(JSON.stringify(res.body)).not.toMatch(/reporter/i);
  });

  it('shows a purged target as unavailable', async () => {
    const reviewer = await reviewerAgent(testApp);
    const record = await openCaseFor(testApp, {
      target: { type: 'post', id: 'p1' },
      authorId: 'author-1',
    });
    await testApp.app
      .get(DatabaseService)
      .transaction((tx) => testApp.app.get(ModerationCases).forgetAuthor(tx, 'author-1'));
    const detail = caseDetailSchema.parse(
      (await reviewer.agent.get(`/admin/cases/${record.id}`).expect(200)).body,
    );
    expect(detail.target).toEqual({
      available: false,
      excerpt: null,
      createdAt: null,
      author: null,
      context: null,
    });
  });

  it('answers 404 case_not_found for an unknown case', async () => {
    const reviewer = await reviewerAgent(testApp);
    const res = await reviewer.agent.get('/admin/cases/unknown').expect(404);
    expect(res.body).toMatchObject({ code: 'case_not_found' });
  });
});
