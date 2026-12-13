import { createTestApp, type TestApp } from '../../test/app';
import { seedTestCatalog } from '../../test/catalog';
import { onboardedAgent } from '../../test/trail';
import { DatabaseService } from '../database/database.service';
import { notificationCenterSchema } from '../notifications/dtos/notifications.dto';
import { postDetailSchema, postListSchema, postSchema, replySchema } from './dtos/post.dto';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

function countRows(table: 'blocks' | 'reports'): Promise<number> {
  const database = testApp.app.get(DatabaseService);
  return database.transaction((tx) => (table === 'blocks' ? tx.block.count() : tx.report.count()));
}

async function threePeople() {
  const ana = await onboardedAgent(testApp, { name: 'Ana' });
  const bia = await onboardedAgent(testApp, { email: 'bia@nortly.dev', name: 'Bia' });
  const caio = await onboardedAgent(testApp, { email: 'caio@nortly.dev', name: 'Caio' });
  return { ana, bia, caio };
}

it('hides a blocked person only for whoever blocked', async () => {
  const { ana, bia, caio } = await threePeople();
  const post = postSchema.parse(
    (await bia.agent.post('/community/posts').send({ text: 'Oi', tag: 'duvida' }).expect(201)).body,
  );
  const thread = postSchema.parse(
    (await caio.agent.post('/community/posts').send({ text: 'Fio', tag: 'duvida' }).expect(201))
      .body,
  );
  await bia.agent
    .post(`/community/posts/${thread.id}/replies`)
    .send({ text: 'Resposta da Bia' })
    .expect(201);
  await ana.agent.post('/community/blocks').send({ userId: bia.user.id }).expect(201);
  const feed = postListSchema.parse((await ana.agent.get('/community/posts').expect(200)).body);
  expect(feed.posts.map((p) => p.id)).toEqual([thread.id]);
  expect(feed.posts[0]?.replyCount).toBe(0);
  expect(
    postDetailSchema.parse((await ana.agent.get(`/community/posts/${post.id}`).expect(200)).body),
  ).toEqual({ visibility: 'hidden' });
  await ana.agent.post(`/community/posts/${post.id}/like`).expect(404);
  const caioFeed = postListSchema.parse(
    (await caio.agent.get('/community/posts').expect(200)).body,
  );
  expect(caioFeed.posts).toHaveLength(2);
});

it('stops notifying and hides what the blocked person already sent', async () => {
  const { ana, bia } = await threePeople();
  const first = postSchema.parse(
    (await ana.agent.post('/community/posts').send({ text: 'Um', tag: 'duvida' }).expect(201)).body,
  );
  await bia.agent
    .post(`/community/posts/${first.id}/replies`)
    .send({ text: 'Antes do bloqueio' })
    .expect(201);
  const before = notificationCenterSchema.parse(
    (await ana.agent.get('/notifications').expect(200)).body,
  );
  expect(before.items).toHaveLength(1);
  await ana.agent.post('/community/blocks').send({ userId: bia.user.id }).expect(201);
  await bia.agent
    .post(`/community/posts/${first.id}/replies`)
    .send({ text: 'Depois do bloqueio' })
    .expect(201);
  const after = notificationCenterSchema.parse(
    (await ana.agent.get('/notifications').expect(200)).body,
  );
  expect(after.items).toEqual([]);
});

it('hides a reported post and reply only for the reporter', async () => {
  const { ana, bia, caio } = await threePeople();
  const post = postSchema.parse(
    (await bia.agent.post('/community/posts').send({ text: 'Spam', tag: 'duvida' }).expect(201))
      .body,
  );
  const thread = postSchema.parse(
    (await caio.agent.post('/community/posts').send({ text: 'Fio', tag: 'duvida' }).expect(201))
      .body,
  );
  const reply = replySchema.parse(
    (
      await bia.agent
        .post(`/community/posts/${thread.id}/replies`)
        .send({ text: 'Resposta' })
        .expect(201)
    ).body,
  );
  await ana.agent
    .post('/community/reports')
    .send({ targetType: 'post', targetId: post.id, reason: 'spam' })
    .expect(201);
  await ana.agent
    .post('/community/reports')
    .send({ targetType: 'reply', targetId: reply.id, reason: 'offensive' })
    .expect(201);
  const anaFeed = postListSchema.parse((await ana.agent.get('/community/posts').expect(200)).body);
  expect(anaFeed.posts.map((p) => p.id)).toEqual([thread.id]);
  expect(anaFeed.posts[0]?.replyCount).toBe(0);
  const caioFeed = postListSchema.parse(
    (await caio.agent.get('/community/posts').expect(200)).body,
  );
  expect(caioFeed.posts).toHaveLength(2);
  expect(caioFeed.posts.find((p) => p.id === thread.id)?.replyCount).toBe(1);
});

it('keeps one row for repeated reports and blocks', async () => {
  const { ana, bia } = await threePeople();
  const post = postSchema.parse(
    (await bia.agent.post('/community/posts').send({ text: 'Oi', tag: 'duvida' }).expect(201)).body,
  );
  for (let attempt = 0; attempt < 2; attempt += 1) {
    await ana.agent
      .post('/community/reports')
      .send({ targetType: 'post', targetId: post.id, reason: 'spam' })
      .expect(201);
    await ana.agent.post('/community/blocks').send({ userId: bia.user.id }).expect(201);
  }
  expect(await countRows('reports')).toBe(1);
  expect(await countRows('blocks')).toBe(1);
});

it('does not hide anything when a member is reported', async () => {
  const { ana, bia } = await threePeople();
  await bia.agent.post('/community/posts').send({ text: 'Oi', tag: 'duvida' }).expect(201);
  await ana.agent
    .post('/community/reports')
    .send({ targetType: 'member', targetId: bia.user.id, reason: 'other' })
    .expect(201);
  const feed = postListSchema.parse((await ana.agent.get('/community/posts').expect(200)).body);
  expect(feed.posts).toHaveLength(1);
});

it('validates reports and blocks', async () => {
  const { ana } = await threePeople();
  const reason = await ana.agent
    .post('/community/reports')
    .send({ targetType: 'post', targetId: 'x', reason: 'boring' })
    .expect(422);
  expect(reason.body).toMatchObject({ code: 'invalid_report' });
  const missing = await ana.agent
    .post('/community/reports')
    .send({ targetType: 'post', targetId: 'ghost', reason: 'spam' })
    .expect(404);
  expect(missing.body).toMatchObject({ code: 'target_not_found' });
  const self = await ana.agent.post('/community/blocks').send({ userId: ana.user.id }).expect(422);
  expect(self.body).toMatchObject({ code: 'invalid_block' });
  const noBody = await ana.agent.post('/community/blocks').send({}).expect(422);
  expect(noBody.body).toMatchObject({ code: 'invalid_block' });
  const ghost = await ana.agent.post('/community/blocks').send({ userId: 'ghost' }).expect(404);
  expect(ghost.body).toMatchObject({ code: 'person_not_found' });
});

it('opens one case per target and groups the reports of different people', async () => {
  const { ana, bia, caio } = await threePeople();
  const post = postSchema.parse(
    (await bia.agent.post('/community/posts').send({ text: 'Oi', tag: 'duvida' }).expect(201)).body,
  );
  const report = { targetType: 'post', targetId: post.id };
  const first = await ana.agent
    .post('/community/reports')
    .send({ ...report, reason: 'spam' })
    .expect(201);
  expect(first.body).toEqual({ ok: true });
  await ana.agent
    .post('/community/reports')
    .send({ ...report, reason: 'other' })
    .expect(201);
  await caio.agent
    .post('/community/reports')
    .send({ ...report, reason: 'offensive' })
    .expect(201);
  const database = testApp.app.get(DatabaseService);
  const cases = await database.transaction((tx) => tx.moderationCase.findMany());
  expect(cases).toHaveLength(1);
  expect(cases[0]).toMatchObject({
    targetType: 'post',
    targetId: post.id,
    authorId: bia.user.id,
    status: 'open',
    reportCount: 2,
    reasons: { spam: 1, offensive: 1, other: 0, misinformation: 0, inappropriate: 0 },
    evidence: { excerpt: 'Oi', authorName: 'Bia' },
  });
});
