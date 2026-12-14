import { PrismaPg } from '@prisma/adapter-pg';
import { createTestApp, type TestApp } from '../../test/app';
import { signIn } from '../../test/session';
import { reviewerAgent } from '../../test/staff';
import { accountInfoSchema } from '../account/dtos/account.dto';
import { reviewsSchema } from '../admin/dtos/admin.dto';
import {
  aiUsageSchema,
  interviewSessionSchema,
  latestResumeAnalysisSchema,
} from '../ai-tools/dtos/ai-tools.dto';
import { albumSchema } from '../album/dtos/album.dto';
import { Argon2PasswordHasher } from '../auth/services/argon2-password-hasher';
import { planOverviewSchema } from '../billing/dtos/plan.dto';
import { mentorListSchema } from '../community/dtos/people.dto';
import { postListSchema } from '../community/dtos/post.dto';
import { profileOverviewSchema } from '../profile/dtos/profile.dto';
import { progressOverviewSchema } from '../progress/dtos/progress.dto';
import { weeklyRankingSchema } from '../ranking/dtos/ranking.dto';
import { roomListSchema } from '../rooms/dtos/room.dto';
import { shellSummarySchema } from '../shell/dtos/summary.dto';
import { stageDetailsSchema, trailSchema } from '../trail/dtos/trail.dto';
import { PrismaClient } from './generated/prisma/client';
import { seedAll } from './seed-all';

const seedTimeoutMs = 300_000;

let testApp: TestApp;

beforeAll(async () => {
  testApp = await createTestApp();
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: testApp.databaseUrl }),
  });
  try {
    await prisma.$transaction((tx) => seedAll(tx, new Argon2PasswordHasher(), new Date()), {
      timeout: seedTimeoutMs,
      maxWait: seedTimeoutMs,
    });
  } finally {
    await prisma.$disconnect();
  }
}, seedTimeoutMs);

afterAll(async () => {
  await testApp.close();
});

it('leaves Ana on the last stage of the Eixo Prova trail with a streak at risk', async () => {
  const agent = await signIn(testApp, 'ana@nortly.dev');
  const trail = trailSchema.parse((await agent.get('/trail').expect(200)).body);
  expect(trail.stage).toMatchObject({ index: 6, tasksDone: 1 });
  const progress = progressOverviewSchema.parse((await agent.get('/progress').expect(200)).body);
  expect(progress.streak).toEqual({ current: 6, record: 12, countedToday: false });
  expect(progress.history.some((entry) => entry.kind === 'bonus')).toBe(true);
  expect(progress.history.some((entry) => entry.kind === 'stage')).toBe(true);
  const summary = shellSummarySchema.parse((await agent.get('/me/summary').expect(200)).body);
  expect(summary.streak.atRisk).toBe(true);
  expect(summary.xp.total).toBeGreaterThan(0);
});

it('builds a real weekly ranking for last week', async () => {
  const agent = await signIn(testApp, 'ana@nortly.dev');
  const ranking = weeklyRankingSchema.parse(
    (await agent.get('/ranking/weekly?week=last').expect(200)).body,
  );
  expect(ranking.top).toHaveLength(20);
  expect(new Set(ranking.top.map((entry) => entry.xp)).size).toBeGreaterThan(5);
});

it('gives the current week a spread of competitors too', async () => {
  const agent = await signIn(testApp, 'ana@nortly.dev');
  const ranking = weeklyRankingSchema.parse((await agent.get('/ranking/weekly').expect(200)).body);
  expect(ranking.top.length).toBeGreaterThan(10);
  expect(ranking.me.position).toBeGreaterThan(0);
});

it('has half of the competitors marking the first recommendation as helpful', async () => {
  const agent = await signIn(testApp, 'ana@nortly.dev');
  const stage = stageDetailsSchema.parse(
    (await agent.get('/stages/aritmetica-e-logica').expect(200)).body,
  );
  expect(stage.recommendation).toMatchObject({ mentorName: 'Carla Menezes', helpedCount: 10 });
});

it('lets a competitor and a mentor sign in and open their trail', async () => {
  for (const email of ['bia@nortly.dev', 'carla@nortly.dev']) {
    const agent = await signIn(testApp, email);
    await agent.get('/trail').expect(200);
  }
});

it('keeps the admin without enrollment', async () => {
  const agent = await signIn(testApp, 'admin@nortly.dev');
  await agent.get('/trail').expect(409);
});

describe('social seed', () => {
  it('seeds a living community around Ana', async () => {
    const agent = await signIn(testApp, 'ana@nortly.dev');
    const feed = postListSchema.parse((await agent.get('/community/posts').expect(200)).body);
    expect(new Set(feed.posts.map((p) => p.author.id)).size).toBeGreaterThanOrEqual(4);
    expect(feed.posts.some((p) => p.author.name === 'Igor')).toBe(false);
    expect(feed.posts.some((p) => p.tag === 'conquista' && p.sticker === 'welcome')).toBe(true);
    const mentors = mentorListSchema.parse(
      (await agent.get('/community/mentors').expect(200)).body,
    ).mentors;
    expect(mentors).toHaveLength(4);
    expect(mentors.every((m) => m.bio.length > 0)).toBe(true);
    expect(mentors.find((m) => m.name === 'Carla Menezes')).toMatchObject({ trailsPublished: 1 });
    const rooms = roomListSchema.parse(
      (await agent.get('/community/rooms').expect(200)).body,
    ).rooms;
    expect(new Set(rooms.map((r) => r.status))).toEqual(new Set(['live', 'full', 'scheduled']));
    expect(rooms.map((r) => r.name)).toEqual(
      expect.arrayContaining(['Sala Cloud', 'Sala Dados', 'Sala Back-end', 'Revisão de SQL']),
    );
    const summary = shellSummarySchema.parse((await agent.get('/me/summary').expect(200)).body);
    expect(summary.studyRoom).not.toBeNull();
    expect(summary.unreadNotifications).toBe(1);
  });

  it('keeps the progress of Ana and unlocks the community stickers', async () => {
    const agent = await signIn(testApp, 'ana@nortly.dev');
    const progress = progressOverviewSchema.parse((await agent.get('/progress').expect(200)).body);
    expect(progress.streak).toEqual({ current: 6, record: 12, countedToday: false });
    const trail = trailSchema.parse((await agent.get('/trail').expect(200)).body);
    expect(trail.stage).toMatchObject({ index: 6 });
    const album = albumSchema.parse((await agent.get('/album').expect(200)).body);
    const unlocked = album.stickers.filter((s) => s.unlocked).map((s) => s.id);
    expect(unlocked).toEqual(expect.arrayContaining(['in-group', 'first-post']));
  });

  it('shows Ana her own profile details', async () => {
    const agent = await signIn(testApp, 'ana@nortly.dev');
    const profile = profileOverviewSchema.parse((await agent.get('/profile').expect(200)).body);
    expect(profile).toMatchObject({ jobTitle: 'Analista administrativa', situation: 'other-area' });
  });

  it('leaves the pending mentor trail for the admin to decide', async () => {
    const student = await signIn(testApp, 'admin@nortly.dev');
    await student.get('/admin/reviews').expect(401);
    const reviewer = await reviewerAgent(testApp);
    const reviews = reviewsSchema.parse(
      (await reviewer.agent.get('/admin/reviews').expect(200)).body,
    );
    expect(reviews.mentorships).toEqual([]);
    expect(reviews.trails.map((trail) => trail.mentorName)).toEqual(['Rafael Lima']);
  });
});

describe('ai and billing seed', () => {
  it('seeds ai history, a paid mentor and interview questions', async () => {
    const ana = await signIn(testApp, 'ana@nortly.dev');
    expect(aiUsageSchema.parse((await ana.get('/ai/usage').expect(200)).body)).toMatchObject({
      tier: 'free',
      resume: { used: 0, remaining: 1 },
    });
    const latest = latestResumeAnalysisSchema.parse(
      (await ana.get('/ai/resume/analyses/latest').expect(200)).body,
    );
    expect(latest.analysis).not.toBeNull();
    const session = interviewSessionSchema.parse(
      (await ana.post('/ai/interviews').expect(201)).body,
    );
    expect(session.questions.map((q) => q.id)).toContain('q-sobre-voce');
    const carla = await signIn(testApp, 'carla@nortly.dev');
    const plan = planOverviewSchema.parse((await carla.get('/plans').expect(200)).body);
    expect(plan.subscription).toMatchObject({ tier: 'paid', status: 'active', cardLast4: '4242' });
  });

  it('unlocks the resume sticker and counts the saved result for Ana', async () => {
    const ana = await signIn(testApp, 'ana@nortly.dev');
    const album = albumSchema.parse((await ana.get('/album').expect(200)).body);
    expect(album.stickers.find((s) => s.id === 'resume')?.unlocked).toBe(true);
    const account = accountInfoSchema.parse((await ana.get('/account').expect(200)).body);
    expect(account.savedResults).toEqual({ resume: 1, interview: 0 });
  });
});
