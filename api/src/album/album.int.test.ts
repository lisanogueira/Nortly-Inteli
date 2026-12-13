import { createTestApp, type TestApp } from '../../test/app';
import { seedTestCatalog } from '../../test/catalog';
import { answersFor } from '../../test/catalog-data';
import { pdfWithText } from '../../test/pdf';
import { insertRoom, minutesAgo } from '../../test/rooms';
import { createUser, signIn } from '../../test/session';
import { onboardedAgent } from '../../test/trail';
import { postListSchema } from '../community/dtos/post.dto';
import { albumSchema, shareResultSchema } from './dtos/album.dto';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

function unlocked(body: unknown): string[] {
  return albumSchema
    .parse(body)
    .stickers.filter((sticker) => sticker.unlocked)
    .map((sticker) => sticker.id);
}

it('starts with the welcome sticker as new', async () => {
  const { agent } = await onboardedAgent(testApp);
  const album = albumSchema.parse((await agent.get('/album').expect(200)).body);
  expect(album).toMatchObject({ unlockedCount: 1, total: 13 });
  expect(album.stickers[0]).toEqual({ id: 'welcome', group: 'habit', unlocked: true, isNew: true });
});

it('marks a sticker as seen and keeps locked ones untouched', async () => {
  const { agent } = await onboardedAgent(testApp);
  const seen = albumSchema.parse(
    (await agent.post('/album/stickers/welcome/seen').expect(200)).body,
  );
  expect(seen.stickers[0]).toMatchObject({ unlocked: true, isNew: false });
  const locked = albumSchema.parse(
    (await agent.post('/album/stickers/fire-week/seen').expect(200)).body,
  );
  expect(locked.stickers.find((sticker) => sticker.id === 'fire-week')).toMatchObject({
    unlocked: false,
    isNew: false,
  });
  const again = albumSchema.parse((await agent.get('/album').expect(200)).body);
  expect(again.stickers[0]?.isNew).toBe(false);
});

it('rejects an unknown sticker', async () => {
  const { agent } = await onboardedAgent(testApp);
  const res = await agent.post('/album/stickers/xyz/seen').expect(404);
  expect(res.body).toMatchObject({ code: 'sticker_not_found' });
});

it('unlocks study stickers as tasks are completed', async () => {
  const { agent } = await onboardedAgent(testApp);
  await agent
    .post('/tasks/be-t1/complete')
    .send({ answers: answersFor('be-t1', 3) })
    .expect(200);
  expect(unlocked((await agent.get('/album').expect(200)).body)).toEqual([
    'welcome',
    'first-day',
    'first-task',
    'first-try',
  ]);
  await agent
    .post('/tasks/be-t2/complete')
    .send({ answers: answersFor('be-t2', 2) })
    .expect(200);
  expect(unlocked((await agent.get('/album').expect(200)).body)).toEqual([
    'welcome',
    'first-day',
    'first-task',
    'first-try',
    'stage-closed',
    'with-mentor',
  ]);
});

it('has nothing unlocked before onboarding and requires a session', async () => {
  await createUser(testApp, { email: 'novo@nortly.dev' });
  const agent = await signIn(testApp, 'novo@nortly.dev');
  const album = albumSchema.parse((await agent.get('/album').expect(200)).body);
  expect(album.unlockedCount).toBe(0);
  await testApp.request().get('/album').expect(401);
});

describe('community stickers', () => {
  it('shares an unlocked sticker as a conquista post and unlocks first-post', async () => {
    const ana = await onboardedAgent(testApp, { name: 'Ana' });
    const bia = await onboardedAgent(testApp, { email: 'bia@nortly.dev', name: 'Bia' });
    const shared = shareResultSchema.parse(
      (await ana.agent.post('/album/stickers/welcome/share').send({ text: 'Comecei!' }).expect(201))
        .body,
    );
    const feed = postListSchema.parse((await bia.agent.get('/community/posts').expect(200)).body);
    expect(feed.posts[0]).toMatchObject({
      id: shared.postId,
      tag: 'conquista',
      sticker: 'welcome',
      text: 'Comecei!',
    });
    expect(unlocked((await ana.agent.get('/album').expect(200)).body)).toContain('first-post');
  });

  it('refuses locked and unknown stickers and blank texts', async () => {
    const { agent } = await onboardedAgent(testApp);
    const locked = await agent
      .post('/album/stickers/fire-week/share')
      .send({ text: 'Oi' })
      .expect(409);
    expect(locked.body).toMatchObject({ code: 'sticker_locked' });
    const unknown = await agent.post('/album/stickers/xyz/share').send({ text: 'Oi' }).expect(404);
    expect(unknown.body).toMatchObject({ code: 'sticker_not_found' });
    const blank = await agent.post('/album/stickers/welcome/share').send({ text: '' }).expect(422);
    expect(blank.body).toMatchObject({ code: 'invalid_post' });
    const noBody = await agent.post('/album/stickers/welcome/share').send({}).expect(422);
    expect(noBody.body).toMatchObject({ code: 'invalid_post' });
  });

  it('unlocks in-group after joining a live room and keeps it after leaving', async () => {
    const creator = await onboardedAgent(testApp, { email: 'criador@nortly.dev' });
    const { agent } = await onboardedAgent(testApp);
    const roomId = await insertRoom(testApp, {
      creatorId: creator.user.id,
      startsAt: minutesAgo(10),
    });
    expect(unlocked((await agent.get('/album').expect(200)).body)).not.toContain('in-group');
    await agent.post(`/community/rooms/${roomId}/join`).expect(200);
    expect(unlocked((await agent.get('/album').expect(200)).body)).toContain('in-group');
    await agent.post(`/community/rooms/${roomId}/leave`).expect(200);
    expect(unlocked((await agent.get('/album').expect(200)).body)).toContain('in-group');
  });
});

describe('ai stickers', () => {
  const pdf = pdfWithText('Experiencia: 3 anos. Projetos: API com 40% menos latencia. Formacao.');

  it('starts locked, unlocks resume after an analysis and keeps it after clearing', async () => {
    const { agent } = await onboardedAgent(testApp);
    const fresh = albumSchema.parse((await agent.get('/album').expect(200)).body);
    for (const id of ['resume', 'interview']) {
      expect(fresh.stickers.find((sticker) => sticker.id === id)).toMatchObject({
        unlocked: false,
      });
    }
    await agent.post('/ai/resume/analyses').attach('file', pdf, 'curriculo.pdf').expect(201);
    const album = albumSchema.parse((await agent.get('/album').expect(200)).body);
    expect(album.stickers.find((sticker) => sticker.id === 'resume')).toMatchObject({
      unlocked: true,
      isNew: true,
    });
    await agent.delete('/account/saved-results/resume').expect(200);
    expect(unlocked((await agent.get('/album').expect(200)).body)).toContain('resume');
  });

  it('does not unlock interview by starting one', async () => {
    const { agent } = await onboardedAgent(testApp);
    await agent.post('/ai/interviews').expect(201);
    expect(unlocked((await agent.get('/album').expect(200)).body)).not.toContain('interview');
  });
});
