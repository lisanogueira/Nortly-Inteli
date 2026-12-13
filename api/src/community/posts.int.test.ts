import { createTestApp, type TestApp } from '../../test/app';
import { jpegDataUrl } from '../../test/avatar';
import { seedTestCatalog } from '../../test/catalog';
import { markClosed } from '../../test/social';
import { onboardedAgent } from '../../test/trail';
import { notificationCenterSchema } from '../notifications/dtos/notifications.dto';
import { avatarSchema } from '../profile/dtos/profile.dto';
import {
  likeResultSchema,
  postDetailSchema,
  postListSchema,
  postSchema,
  replySchema,
} from './dtos/post.dto';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

async function twoPeople() {
  const ana = await onboardedAgent(testApp, { name: 'Ana' });
  const bia = await onboardedAgent(testApp, { email: 'bia@nortly.dev', name: 'Bia' });
  return { ana, bia };
}

it('publishes, replies and notifies the post author', async () => {
  const { ana, bia } = await twoPeople();
  const post = postSchema.parse(
    (
      await ana.agent
        .post('/community/posts')
        .send({ text: '  Dúvida sobre APIs  ', tag: 'duvida' })
        .expect(201)
    ).body,
  );
  expect(post).toMatchObject({
    text: 'Dúvida sobre APIs',
    tag: 'duvida',
    sticker: null,
    likes: 0,
    replyCount: 0,
    author: { isMe: true, careerId: 'eixo-prova' },
  });
  await bia.agent
    .post(`/community/posts/${post.id}/replies`)
    .send({ text: 'Servidor é a máquina.' })
    .expect(201);
  const detail = postDetailSchema.parse(
    (await ana.agent.get(`/community/posts/${post.id}`).expect(200)).body,
  );
  expect(detail).toMatchObject({ visibility: 'visible', post: { replyCount: 1 } });
  const center = notificationCenterSchema.parse(
    (await ana.agent.get('/notifications').expect(200)).body,
  );
  expect(center.items[0]).toMatchObject({
    kind: 'community',
    title: 'Bia respondeu sua conversa',
    read: false,
  });
});

it('lists the feed newest first', async () => {
  const { ana, bia } = await twoPeople();
  const first = postSchema.parse(
    (await ana.agent.post('/community/posts').send({ text: 'Um', tag: 'duvida' }).expect(201)).body,
  );
  const second = postSchema.parse(
    (
      await bia.agent
        .post('/community/posts')
        .send({ text: 'Dois', tag: 'eixo-perfil' })
        .expect(201)
    ).body,
  );
  const feed = postListSchema.parse((await ana.agent.get('/community/posts').expect(200)).body);
  expect(feed.posts.map((post) => post.id)).toEqual([second.id, first.id]);
});

it('validates posts and replies', async () => {
  const { ana } = await twoPeople();
  const unpublished = await ana.agent
    .post('/community/posts')
    .send({ text: 'Oi', tag: 'simulado-adaptativo' })
    .expect(422);
  expect(unpublished.body).toMatchObject({ code: 'invalid_post' });
  const long = await ana.agent
    .post('/community/posts')
    .send({ text: 'a'.repeat(1001), tag: 'duvida' })
    .expect(422);
  expect(long.body).toMatchObject({ code: 'invalid_post' });
  const post = postSchema.parse(
    (await ana.agent.post('/community/posts').send({ text: 'Oi', tag: 'duvida' }).expect(201)).body,
  );
  const empty = await ana.agent
    .post(`/community/posts/${post.id}/replies`)
    .send({ text: '' })
    .expect(422);
  expect(empty.body).toMatchObject({ code: 'invalid_reply' });
  const missing = await ana.agent.get('/community/posts/ghost').expect(404);
  expect(missing.body).toMatchObject({ code: 'post_not_found' });
});

it('toggles post and reply likes', async () => {
  const { ana, bia } = await twoPeople();
  const post = postSchema.parse(
    (await ana.agent.post('/community/posts').send({ text: 'Oi', tag: 'duvida' }).expect(201)).body,
  );
  const liked = likeResultSchema.parse(
    (await bia.agent.post(`/community/posts/${post.id}/like`).expect(200)).body,
  );
  expect(liked).toEqual({ liked: true, likes: 1 });
  const unliked = likeResultSchema.parse(
    (await bia.agent.post(`/community/posts/${post.id}/like`).expect(200)).body,
  );
  expect(unliked).toEqual({ liked: false, likes: 0 });
  const reply = replySchema.parse(
    (await bia.agent.post(`/community/posts/${post.id}/replies`).send({ text: 'Olá' }).expect(201))
      .body,
  );
  const replyLike = likeResultSchema.parse(
    (await ana.agent.post(`/community/posts/${post.id}/replies/${reply.id}/like`).expect(200)).body,
  );
  expect(replyLike).toEqual({ liked: true, likes: 1 });
  const missing = await ana.agent
    .post(`/community/posts/${post.id}/replies/ghost/like`)
    .expect(404);
  expect(missing.body).toMatchObject({ code: 'reply_not_found' });
});

it('hides the posts of a closed account from the feed', async () => {
  const { ana, bia } = await twoPeople();
  await bia.agent.post('/community/posts').send({ text: 'Do Bia', tag: 'duvida' }).expect(201);
  await markClosed(testApp, bia.user.id);
  const feed = postListSchema.parse((await ana.agent.get('/community/posts').expect(200)).body);
  expect(feed.posts).toEqual([]);
});

it('skips the notification when the author turned replies off', async () => {
  const { ana, bia } = await twoPeople();
  await ana.agent.patch('/notifications/preferences').send({ communityReplies: false }).expect(200);
  const post = postSchema.parse(
    (await ana.agent.post('/community/posts').send({ text: 'Oi', tag: 'duvida' }).expect(201)).body,
  );
  await bia.agent.post(`/community/posts/${post.id}/replies`).send({ text: 'Olá' }).expect(201);
  const center = notificationCenterSchema.parse(
    (await ana.agent.get('/notifications').expect(200)).body,
  );
  expect(center.items).toEqual([]);
});

it('requires a session', async () => {
  await testApp.request().get('/community/posts').expect(401);
});

it('shows the author photo to others and null without one', async () => {
  const { ana, bia } = await twoPeople();
  const photo = avatarSchema.parse(
    (await bia.agent.put('/profile/avatar').send({ image: jpegDataUrl() }).expect(200)).body,
  );
  await ana.agent.post('/community/posts').send({ text: 'Sem foto', tag: 'duvida' }).expect(201);
  await bia.agent.post('/community/posts').send({ text: 'Com foto', tag: 'duvida' }).expect(201);
  const feed = postListSchema.parse((await ana.agent.get('/community/posts').expect(200)).body);
  expect(feed.posts.find((post) => post.author.id === bia.user.id)?.author.avatarUrl).toBe(
    photo.avatarUrl,
  );
  expect(feed.posts.find((post) => post.author.id === ana.user.id)?.author.avatarUrl).toBeNull();
});
