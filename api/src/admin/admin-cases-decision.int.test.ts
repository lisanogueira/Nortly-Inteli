import { createTestApp, type TestApp } from '../../test/app';
import { openCaseFor } from '../../test/cases';
import { seedTestCatalog } from '../../test/catalog';
import { reviewerAgent, staffAuditActions, type StaffAgent } from '../../test/staff';
import { onboardedAgent } from '../../test/trail';
import { AccountAccess } from '../auth';
import { postListSchema, postSchema } from '../community/dtos/post.dto';
import { DatabaseService } from '../database/database.service';
import { caseDetailSchema } from './dtos/admin-case.dto';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

const reason = 'Conteúdo ofensivo à comunidade';

function decide(staff: StaffAgent, caseId: string, body: object, key = 'decision-key-1') {
  return staff
    .mutate('post', `/admin/cases/${caseId}/decision`)
    .set('Idempotency-Key', key)
    .send(body);
}

async function authorWithPost() {
  const author = await onboardedAgent(testApp, { email: 'autora@nortly.dev', name: 'Autora' });
  const reader = await onboardedAgent(testApp, { email: 'leitor@nortly.dev', name: 'Leitor' });
  const post = postSchema.parse(
    (await author.agent.post('/community/posts').send({ text: 'Texto', tag: 'duvida' }).expect(201))
      .body,
  );
  const record = await openCaseFor(testApp, {
    target: { type: 'post', id: post.id },
    authorId: author.user.id,
  });
  return { author, reader, post, record };
}

describe('POST /admin/cases/:caseId/decision', () => {
  it('requires a staff session with the Origin, CSRF and idempotency headers', async () => {
    const reviewer = await reviewerAgent(testApp);
    const { record } = await authorWithPost();
    const url = `/admin/cases/${record.id}/decision`;
    await testApp.request().post(url).send({}).expect(401);
    await reviewer.agent.post(url).send({}).expect(403);
    const noKey = await reviewer
      .mutate('post', url)
      .send({ action: 'ignore', reason, version: 1 })
      .expect(422);
    expect(noKey.body).toMatchObject({ code: 'invalid_idempotency_key' });
  });

  it('removes a post from the feed for everyone', async () => {
    const reviewer = await reviewerAgent(testApp);
    const { reader, author, post, record } = await authorWithPost();
    const res = await decide(reviewer, record.id, { action: 'remove', reason, version: 1 }).expect(
      200,
    );
    expect(caseDetailSchema.parse(res.body)).toMatchObject({
      status: 'resolved',
      resolution: 'removed',
      version: 2,
    });
    for (const { agent } of [reader, author]) {
      const feed = postListSchema.parse((await agent.get('/community/posts').expect(200)).body);
      expect(feed.posts.map((item) => item.id)).not.toContain(post.id);
    }
  });

  it('suspends the author who then gets 403 on the next call', async () => {
    const reviewer = await reviewerAgent(testApp);
    const { author, record } = await authorWithPost();
    await author.agent.get('/auth/me').expect(200);
    await decide(reviewer, record.id, {
      action: 'suspend',
      reason,
      removeContent: true,
      version: 1,
    }).expect(200);
    const res = await author.agent.get('/auth/me').expect(403);
    expect(res.body).toMatchObject({ code: 'account_suspended' });
  });

  it('creates a single sanction no matter how many reports the case had', async () => {
    const reviewer = await reviewerAgent(testApp);
    const { author, record } = await authorWithPost();
    for (const reportReason of ['spam', 'offensive'] as const) {
      await openCaseFor(testApp, {
        target: { type: 'post', id: record.targetId },
        authorId: author.user.id,
        reason: reportReason,
      });
    }
    await decide(reviewer, record.id, {
      action: 'suspend',
      reason,
      removeContent: false,
      version: 1,
    }).expect(200);
    const sanctions = await testApp.app
      .get(DatabaseService)
      .transaction((tx) => tx.accountSanction.findMany({ where: { userId: author.user.id } }));
    expect(sanctions).toHaveLength(1);
    expect(sanctions[0]).toMatchObject({ kind: 'suspension', caseId: record.id });
  });

  it('records the case.decided event and rejects stale versions', async () => {
    const reviewer = await reviewerAgent(testApp);
    const { record } = await authorWithPost();
    await decide(reviewer, record.id, { action: 'ignore', reason, version: 9 }).expect(409);
    await decide(reviewer, record.id, { action: 'ignore', reason, version: 1 }).expect(200);
    await expect(staffAuditActions(testApp, record.id)).resolves.toEqual(['case.decided']);
    const again = await decide(
      reviewer,
      record.id,
      { action: 'ignore', reason, version: 2 },
      'decision-key-2',
    );
    expect(again.status).toBe(409);
    expect(again.body).toMatchObject({ code: 'case_resolved' });
  });

  it('validates the body and the action for the target', async () => {
    const reviewer = await reviewerAgent(testApp);
    const record = await openCaseFor(testApp, {
      target: { type: 'recommendation', id: 'rec-1' },
      authorId: 'mentor-1',
    });
    await decide(reviewer, record.id, { action: 'ignore', reason: 'curto', version: 1 }).expect(
      422,
    );
    await decide(reviewer, record.id, { action: 'suspend', reason, version: 1 }).expect(422);
    const res = await decide(reviewer, record.id, {
      action: 'suspend',
      reason,
      removeContent: false,
      version: 1,
    }).expect(422);
    expect(res.body).toMatchObject({ code: 'action_not_allowed' });
    await decide(reviewer, 'unknown', { action: 'ignore', reason, version: 1 }).expect(404);
  });
});

describe('POST /admin/cases/:caseId/decision/undo', () => {
  function undo(staff: StaffAgent, caseId: string, body: object, key = 'undo-key-0001') {
    return staff
      .mutate('post', `/admin/cases/${caseId}/decision/undo`)
      .set('Idempotency-Key', key)
      .send(body);
  }

  it('brings back the removed post and reopens the case', async () => {
    const reviewer = await reviewerAgent(testApp);
    const { reader, post, record } = await authorWithPost();
    const decided = caseDetailSchema.parse(
      (await decide(reviewer, record.id, { action: 'remove', reason, version: 1 }).expect(200))
        .body,
    );
    const res = await undo(reviewer, record.id, {
      decisionId: decided.undo?.decisionId,
      version: decided.version,
    }).expect(200);
    expect(caseDetailSchema.parse(res.body)).toMatchObject({ status: 'open', version: 3 });
    const feed = postListSchema.parse(
      (await reader.agent.get('/community/posts').expect(200)).body,
    );
    expect(feed.posts.map((item) => item.id)).toContain(post.id);
    await expect(staffAuditActions(testApp, record.id)).resolves.toEqual([
      'case.decided',
      'case.decision_undone',
    ]);
  });

  it('lifts the suspension created by the decision so the author can sign in again', async () => {
    const reviewer = await reviewerAgent(testApp);
    const { author, record } = await authorWithPost();
    const decided = caseDetailSchema.parse(
      (
        await decide(reviewer, record.id, {
          action: 'suspend',
          reason,
          removeContent: false,
          version: 1,
        }).expect(200)
      ).body,
    );
    await author.agent.get('/auth/me').expect(403);
    await undo(reviewer, record.id, {
      decisionId: decided.undo?.decisionId,
      version: decided.version,
    }).expect(200);
    await testApp
      .request()
      .post('/auth/login')
      .send({ email: 'autora@nortly.dev', password: 'nortly123' })
      .expect(200);
  });

  it('keeps a ban that replaced the suspension', async () => {
    const reviewer = await reviewerAgent(testApp);
    const { author, record } = await authorWithPost();
    const decided = caseDetailSchema.parse(
      (
        await decide(reviewer, record.id, {
          action: 'suspend',
          reason,
          removeContent: false,
          version: 1,
        }).expect(200)
      ).body,
    );
    await testApp.app.get(DatabaseService).transaction((tx) =>
      testApp.app.get(AccountAccess).ban(
        tx,
        {
          userId: author.user.id,
          reason,
          caseId: null,
          actorId: 'founder',
          expectedVersion: null,
        },
        new Date(),
      ),
    );
    await undo(reviewer, record.id, {
      decisionId: decided.undo?.decisionId,
      version: decided.version,
    }).expect(200);
    const res = await testApp
      .request()
      .post('/auth/login')
      .send({ email: 'autora@nortly.dev', password: 'nortly123' })
      .expect(403);
    expect(res.body).toMatchObject({ code: 'account_banned' });
  });

  it('answers 409 undo_expired outside the ten minute window', async () => {
    const reviewer = await reviewerAgent(testApp);
    const { record } = await authorWithPost();
    const decided = caseDetailSchema.parse(
      (await decide(reviewer, record.id, { action: 'ignore', reason, version: 1 }).expect(200))
        .body,
    );
    await testApp.app.get(DatabaseService).transaction((tx) =>
      tx.moderationCaseDecision.updateMany({
        data: { decidedAt: new Date(Date.now() - 11 * 60_000) },
      }),
    );
    const res = await undo(reviewer, record.id, {
      decisionId: decided.undo?.decisionId,
      version: decided.version,
    }).expect(409);
    expect(res.body).toMatchObject({ code: 'undo_expired' });
  });

  it('answers 404 for an unknown decision and requires the idempotency key', async () => {
    const reviewer = await reviewerAgent(testApp);
    const { record } = await authorWithPost();
    await undo(reviewer, record.id, { decisionId: 'ghost', version: 1 }).expect(404);
    await reviewer
      .mutate('post', `/admin/cases/${record.id}/decision/undo`)
      .send({ decisionId: 'ghost', version: 1 })
      .expect(422);
  });
});
