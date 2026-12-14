import { createTestApp, type TestApp } from '../../test/app';
import { jpegDataUrl } from '../../test/avatar';
import { seedTestCatalog } from '../../test/catalog';
import { verifyMentor } from '../../test/mentorship';
import { insertRoom, minutesAgo } from '../../test/rooms';
import { setPrivacy } from '../../test/social';
import { onboardedAgent } from '../../test/trail';
import { grantXp } from '../../test/xp';
import { mentorListSchema, personProfileSchema } from '../community/dtos/people.dto';
import { postDetailSchema, postListSchema, postSchema } from '../community/dtos/post.dto';
import {
  avatarSchema,
  connectionsSchema,
  profileOverviewSchema,
} from '../profile/dtos/profile.dto';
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
  const bia = await onboardedAgent(testApp, {
    email: 'bia@nortly.dev',
    name: 'Bia Secreta',
    careerId: 'eixo-perfil',
  });
  const biaPhoto = avatarSchema.parse(
    (await bia.agent.put('/profile/avatar').send({ image: jpegDataUrl() }).expect(200)).body,
  ).avatarUrl;
  if (!biaPhoto) throw new Error('expected an uploaded photo');
  await setPrivacy(bia.agent, { showAvatar: false, showCareer: false });
  await verifyMentor(testApp, bia.user.id);
  const anaPost = postSchema.parse(
    (await ana.agent.post('/community/posts').send({ text: 'Da Ana', tag: 'duvida' }).expect(201))
      .body,
  );
  const biaPost = postSchema.parse(
    (await bia.agent.post('/community/posts').send({ text: 'Da Bia', tag: 'duvida' }).expect(201))
      .body,
  );
  await bia.agent
    .post(`/community/posts/${anaPost.id}/replies`)
    .send({ text: 'Resposta da Bia' })
    .expect(201);
  const biaRoom = await insertRoom(testApp, { creatorId: bia.user.id, startsAt: minutesAgo(10) });
  const anaRoom = await insertRoom(testApp, { creatorId: ana.user.id, startsAt: minutesAgo(20) });
  const soonRoom = await insertRoom(testApp, {
    creatorId: ana.user.id,
    startsAt: new Date(Date.now() + 60 * 60_000),
  });
  await bia.agent.post(`/community/rooms/${anaRoom}/join`).expect(200);
  await bia.agent.post(`/community/rooms/${soonRoom}/remind`).expect(200);
  await grantXp(testApp, bia.user.id, 80, new Date());
  return { ana, bia, biaPhoto, anaPost, biaPost, biaRoom, anaRoom, soonRoom };
}

async function collect(
  agent: Awaited<ReturnType<typeof scene>>['ana']['agent'],
  postIds: string[],
  roomIds: string[],
  personId: string,
): Promise<Record<string, unknown>> {
  const bodies: Record<string, unknown> = {};
  const read = async (path: string) => (await agent.get(path).expect(200)).body as unknown;
  bodies['feed'] = await read('/community/posts');
  for (const id of postIds) bodies[`post:${id}`] = await read(`/community/posts/${id}`);
  bodies['rooms'] = await read('/community/rooms');
  for (const id of roomIds) bodies[`room:${id}`] = await read(`/community/rooms/${id}`);
  bodies['mentors'] = await read('/community/mentors');
  bodies['person'] = await read(`/community/people/${personId}`);
  bodies['ranking'] = await read('/ranking/weekly');
  bodies['notifications'] = await read('/notifications');
  bodies['summary'] = await read('/me/summary');
  bodies['profile'] = await read('/profile');
  return bodies;
}

it('never leaks the career, photo or profile of a person who hid them', async () => {
  const { ana, bia, biaPhoto, anaPost, biaPost, biaRoom, anaRoom, soonRoom } = await scene();
  const postIds = [anaPost.id, biaPost.id];
  const roomIds = [biaRoom, anaRoom, soonRoom];
  const seenByAna = await collect(ana.agent, postIds, roomIds, bia.user.id);
  const serialized = JSON.stringify(seenByAna);
  expect(serialized).not.toContain('eixo-perfil');
  expect(serialized).not.toMatch(/"avatarUrl":"/);
  expect(serialized).not.toContain(biaPhoto);
  expect((await fetch(biaPhoto)).ok).toBe(true);
  expect(serialized).toContain('Bia Secreta');

  const feed = postListSchema.parse(seenByAna['feed']);
  const biaAuthored = feed.posts.filter((post) => post.author.id === bia.user.id);
  expect(biaAuthored).toHaveLength(1);
  expect(biaAuthored[0]?.author).toMatchObject({ name: 'Bia Secreta', careerId: null });
  const detail = postDetailSchema.parse(seenByAna[`post:${anaPost.id}`]);
  if (detail.visibility !== 'visible') throw new Error('expected a visible post');
  expect(detail.replies[0]?.author).toMatchObject({ name: 'Bia Secreta', careerId: null });

  const rooms = roomListSchema.parse(seenByAna['rooms']);
  expect(rooms.rooms.map((room) => room.id)).toContain(biaRoom);
  const roomDetail = roomDetailSchema.parse(seenByAna[`room:${anaRoom}`]);
  expect(roomDetail.participants).toEqual([
    expect.objectContaining({ id: bia.user.id, name: 'Bia Secreta' }),
  ]);
  expect(roomDetailSchema.parse(seenByAna[`room:${biaRoom}`]).creatorName).toBe('Bia Secreta');
  expect(roomDetailSchema.parse(seenByAna[`room:${soonRoom}`]).interested).toEqual(
    expect.arrayContaining([{ id: bia.user.id, name: 'Bia Secreta' }]),
  );

  const mentors = mentorListSchema.parse(seenByAna['mentors']).mentors;
  expect(mentors).toEqual([expect.objectContaining({ name: 'Bia Secreta', careerId: null })]);
  expect(personProfileSchema.parse(seenByAna['person'])).toEqual({
    visibility: 'private',
    id: bia.user.id,
    name: 'Bia Secreta',
  });
});

it('shows the person their own career and the full profile', async () => {
  const { bia, biaPhoto, biaPost, biaRoom, anaRoom } = await scene();
  const seenByBia = await collect(bia.agent, [biaPost.id], [biaRoom, anaRoom], bia.user.id);
  const feed = postListSchema.parse(seenByBia['feed']);
  const mine = feed.posts.find((post) => post.author.id === bia.user.id)?.author;
  expect(mine).toMatchObject({ careerId: 'eixo-perfil', avatarUrl: biaPhoto });
  expect(profileOverviewSchema.parse(seenByBia['profile']).avatarUrl).toBe(biaPhoto);
  expect(shellSummarySchema.parse(seenByBia['summary']).user.avatarUrl).toBe(biaPhoto);
  expect(roomDetailSchema.parse(seenByBia[`room:${anaRoom}`]).participants[0]?.avatarUrl).toBe(
    biaPhoto,
  );
  const mentors = mentorListSchema.parse(seenByBia['mentors']).mentors;
  expect(mentors[0]).toMatchObject({ careerId: 'eixo-perfil', avatarUrl: biaPhoto });
  expect(personProfileSchema.parse(seenByBia['person'])).toMatchObject({ visibility: 'mentor' });
});

it('never leaks a hidden field of a person who is not a mentor', async () => {
  const ana = await onboardedAgent(testApp, { name: 'Ana' });
  const caio = await onboardedAgent(testApp, {
    email: 'caio@nortly.dev',
    name: 'Caio',
    careerId: 'eixo-perfil',
  });
  await caio.agent
    .patch('/profile/about')
    .send({ situation: 'studying', jobTitle: 'Analista secreto' })
    .expect(200);
  const github = connectionsSchema.parse(
    (await caio.agent.post('/profile/connections/github').send({ handle: 'caio-dev' }).expect(200))
      .body,
  ).github;
  if (!github) throw new Error('expected a github handle');
  await caio.agent.get('/album').expect(200);
  await setPrivacy(caio.agent, {
    showCareer: false,
    showJobTitle: false,
    showLevelStreak: false,
    showStickers: false,
    showLinkedin: false,
    showGithub: false,
  });
  const path = `/community/people/${caio.user.id}`;
  const body = (await ana.agent.get(path).expect(200)).body as unknown;
  expect(personProfileSchema.parse(body)).toMatchObject({
    visibility: 'person',
    person: {
      careerId: null,
      title: null,
      level: null,
      streakDays: null,
      stickers: [],
      links: [],
    },
  });
  const serialized = JSON.stringify(body);
  expect(serialized).not.toContain('eixo-perfil');
  expect(serialized).not.toContain('Analista secreto');
  expect(serialized).not.toContain(github);
  await setPrivacy(caio.agent, { showAvatar: false });
  const hidden = personProfileSchema.parse((await ana.agent.get(path).expect(200)).body);
  expect(hidden).toEqual({ visibility: 'private', id: caio.user.id, name: 'Caio' });
  const own = personProfileSchema.parse((await caio.agent.get(path).expect(200)).body);
  expect(own).toMatchObject({
    visibility: 'person',
    person: { careerId: 'eixo-perfil', title: 'Analista secreto' },
  });
});
