import { createTestApp, type TestApp } from '../../test/app';
import { seedTestCatalog } from '../../test/catalog';
import { insertRoom } from '../../test/rooms';
import { onboardedAgent } from '../../test/trail';
import { DatabaseService } from '../database/database.service';
import { roomListSchema } from '../rooms/dtos/room.dto';
import { ContentRemoval } from './content-removal';
import { postDetailSchema, postListSchema, postSchema, replySchema } from './dtos/post.dto';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

const now = () => new Date();

function remove(type: 'post' | 'reply' | 'room', id: string): Promise<boolean> {
  return testApp.app
    .get(DatabaseService)
    .transaction((tx) => testApp.app.get(ContentRemoval).remove(tx, { type, id }, now()));
}

function restore(type: 'post' | 'reply' | 'room', id: string): Promise<boolean> {
  return testApp.app
    .get(DatabaseService)
    .transaction((tx) => testApp.app.get(ContentRemoval).restore(tx, { type, id }));
}

async function setup() {
  const ana = await onboardedAgent(testApp, { name: 'Ana' });
  const bia = await onboardedAgent(testApp, { email: 'bia@nortly.dev', name: 'Bia' });
  const post = postSchema.parse(
    (await ana.agent.post('/community/posts').send({ text: 'Fio', tag: 'duvida' }).expect(201))
      .body,
  );
  const reply = replySchema.parse(
    (
      await bia.agent
        .post(`/community/posts/${post.id}/replies`)
        .send({ text: 'Resposta' })
        .expect(201)
    ).body,
  );
  return { ana, bia, post, reply };
}

it('hides a removed reply from the post thread for everyone', async () => {
  const { ana, bia, post, reply } = await setup();
  await expect(remove('reply', reply.id)).resolves.toBe(true);
  for (const { agent } of [ana, bia]) {
    const detail = postDetailSchema.parse(
      (await agent.get(`/community/posts/${post.id}`).expect(200)).body,
    );
    expect(detail).toMatchObject({ visibility: 'visible', replies: [], post: { replyCount: 0 } });
  }
  await expect(restore('reply', reply.id)).resolves.toBe(true);
  const back = postDetailSchema.parse(
    (await ana.agent.get(`/community/posts/${post.id}`).expect(200)).body,
  );
  expect(back).toMatchObject({ post: { replyCount: 1 } });
});

it('takes a removed post out of the feed and brings it back on restore', async () => {
  const { ana, bia, post } = await setup();
  await remove('post', post.id);
  for (const { agent } of [ana, bia]) {
    const feed = postListSchema.parse((await agent.get('/community/posts').expect(200)).body);
    expect(feed.posts).toEqual([]);
  }
  await restore('post', post.id);
  const feed = postListSchema.parse((await bia.agent.get('/community/posts').expect(200)).body);
  expect(feed.posts.map((item) => item.id)).toEqual([post.id]);
});

it('does not restore a post whose text was purged', async () => {
  const { post } = await setup();
  await remove('post', post.id);
  await testApp.app
    .get(DatabaseService)
    .transaction((tx) => tx.post.update({ where: { id: post.id }, data: { text: '' } }));
  await expect(restore('post', post.id)).resolves.toBe(false);
  const stored = await testApp.app
    .get(DatabaseService)
    .transaction((tx) => tx.post.findUniqueOrThrow({ where: { id: post.id } }));
  expect(stored.removedAt).not.toBeNull();
});

it('takes a removed room out of the room list', async () => {
  const { ana, bia } = await setup();
  const roomId = await insertRoom(testApp, {
    creatorId: ana.user.id,
    startsAt: new Date(Date.now() + 3_600_000),
  });
  const ids = async () =>
    roomListSchema
      .parse((await bia.agent.get('/community/rooms').expect(200)).body)
      .rooms.map((room) => room.id);
  await expect(ids()).resolves.toContain(roomId);
  await remove('room', roomId);
  await expect(ids()).resolves.not.toContain(roomId);
  await bia.agent.get(`/community/rooms/${roomId}`).expect(404);
  await ana.agent.get(`/community/rooms/${roomId}`).expect(404);
  await restore('room', roomId);
  await expect(ids()).resolves.toContain(roomId);
  await bia.agent.get(`/community/rooms/${roomId}`).expect(200);
});
