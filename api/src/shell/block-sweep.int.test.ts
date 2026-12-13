import { createTestApp, type TestApp } from '../../test/app';
import { seedTestCatalog } from '../../test/catalog';
import { verifyMentor } from '../../test/mentorship';
import { insertRoom, minutesAgo } from '../../test/rooms';
import { onboardedAgent } from '../../test/trail';
import { mentorListSchema, personProfileSchema } from '../community/dtos/people.dto';
import { postDetailSchema, postListSchema, postSchema } from '../community/dtos/post.dto';
import { notificationCenterSchema } from '../notifications/dtos/notifications.dto';
import { roomDetailSchema, roomListSchema } from '../rooms/dtos/room.dto';
import { shellSummarySchema } from './dtos/summary.dto';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

async function scene() {
  const ana = await onboardedAgent(testApp, { name: 'Ana' });
  const bia = await onboardedAgent(testApp, { email: 'bia@nortly.dev', name: 'Bia' });
  const caio = await onboardedAgent(testApp, { email: 'caio@nortly.dev', name: 'Caio' });
  await verifyMentor(testApp, bia.user.id);
  await ana.agent.post('/community/blocks').send({ userId: bia.user.id }).expect(201);
  const anaPost = postSchema.parse(
    (await ana.agent.post('/community/posts').send({ text: 'Da Ana', tag: 'duvida' }).expect(201))
      .body,
  );
  const caioPost = postSchema.parse(
    (await caio.agent.post('/community/posts').send({ text: 'Do Caio', tag: 'duvida' }).expect(201))
      .body,
  );
  const biaPost = postSchema.parse(
    (await bia.agent.post('/community/posts').send({ text: 'Da Bia', tag: 'duvida' }).expect(201))
      .body,
  );
  await bia.agent
    .post(`/community/posts/${caioPost.id}/replies`)
    .send({ text: 'Bia no post do Caio' })
    .expect(201);
  await bia.agent
    .post(`/community/posts/${anaPost.id}/replies`)
    .send({ text: 'Bia no post da Ana' })
    .expect(201);
  const biaRoom = await insertRoom(testApp, { creatorId: bia.user.id, startsAt: minutesAgo(5) });
  const caioRoom = await insertRoom(testApp, { creatorId: caio.user.id, startsAt: minutesAgo(30) });
  const soonRoom = await insertRoom(testApp, {
    creatorId: caio.user.id,
    startsAt: new Date(Date.now() + 60 * 60_000),
  });
  for (const email of ['dani@nortly.dev', 'edu@nortly.dev']) {
    const guest = await onboardedAgent(testApp, { email });
    await guest.agent.post(`/community/rooms/${biaRoom}/join`).expect(200);
  }
  await bia.agent.post(`/community/rooms/${caioRoom}/join`).expect(200);
  await bia.agent.post(`/community/rooms/${soonRoom}/remind`).expect(200);
  return { ana, bia, caio, caioPost, biaPost, biaRoom, caioRoom, soonRoom };
}

it('hides every trace of a blocked person from whoever blocked', async () => {
  const { ana, bia, caioPost, biaPost, biaRoom, caioRoom, soonRoom } = await scene();
  const feed = postListSchema.parse((await ana.agent.get('/community/posts').expect(200)).body);
  expect(feed.posts.some((post) => post.author.id === bia.user.id)).toBe(false);
  expect(feed.posts.find((post) => post.id === caioPost.id)?.replyCount).toBe(0);
  const hidden = postDetailSchema.parse(
    (await ana.agent.get(`/community/posts/${biaPost.id}`).expect(200)).body,
  );
  expect(hidden).toEqual({ visibility: 'hidden' });
  const thread = postDetailSchema.parse(
    (await ana.agent.get(`/community/posts/${caioPost.id}`).expect(200)).body,
  );
  if (thread.visibility !== 'visible') throw new Error('expected a visible post');
  expect(thread.replies).toEqual([]);

  const rooms = roomListSchema.parse((await ana.agent.get('/community/rooms').expect(200)).body);
  expect(rooms.rooms.map((room) => room.id)).not.toContain(biaRoom);
  await ana.agent.get(`/community/rooms/${biaRoom}`).expect(404);
  const live = roomDetailSchema.parse(
    (await ana.agent.get(`/community/rooms/${caioRoom}`).expect(200)).body,
  );
  expect(live.participants.map((person) => person.id)).not.toContain(bia.user.id);
  expect(live.status).toBe('live');
  const scheduled = roomDetailSchema.parse(
    (await ana.agent.get(`/community/rooms/${soonRoom}`).expect(200)).body,
  );
  expect(scheduled.interested.map((person) => person.id)).not.toContain(bia.user.id);

  const mentors = mentorListSchema.parse(
    (await ana.agent.get('/community/mentors').expect(200)).body,
  );
  expect(mentors.mentors).toEqual([]);
  await ana.agent.get(`/community/people/${bia.user.id}`).expect(404);

  const summary = shellSummarySchema.parse((await ana.agent.get('/me/summary').expect(200)).body);
  expect(summary.studyRoom?.id).toBe(caioRoom);
  const center = notificationCenterSchema.parse(
    (await ana.agent.get('/notifications').expect(200)).body,
  );
  expect(center.items).toEqual([]);
});

it('keeps everything visible for a third person', async () => {
  const { bia, caio, caioPost, biaPost, biaRoom, caioRoom } = await scene();
  const feed = postListSchema.parse((await caio.agent.get('/community/posts').expect(200)).body);
  expect(feed.posts.some((post) => post.id === biaPost.id)).toBe(true);
  expect(feed.posts.find((post) => post.id === caioPost.id)?.replyCount).toBe(1);
  const rooms = roomListSchema.parse((await caio.agent.get('/community/rooms').expect(200)).body);
  expect(rooms.rooms.map((room) => room.id)).toEqual(expect.arrayContaining([biaRoom, caioRoom]));
  const detail = roomDetailSchema.parse(
    (await caio.agent.get(`/community/rooms/${caioRoom}`).expect(200)).body,
  );
  expect(detail.participants.map((person) => person.id)).toContain(bia.user.id);
  const mentors = mentorListSchema.parse(
    (await caio.agent.get('/community/mentors').expect(200)).body,
  );
  expect(mentors.mentors.map((mentor) => mentor.id)).toEqual([bia.user.id]);
  const person = personProfileSchema.parse(
    (await caio.agent.get(`/community/people/${bia.user.id}`).expect(200)).body,
  );
  expect(person.visibility).toBe('mentor');
});
