import { createTestApp, type TestApp } from '../../test/app';
import { seedTestCatalog } from '../../test/catalog';
import { signIn } from '../../test/session';
import { onboardedAgent } from '../../test/trail';
import {
  connectionsSchema,
  privacySettingsSchema,
  profileOverviewSchema,
} from './dtos/profile.dto';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

const registration = {
  nickname: 'Bia',
  phone: '(11) 91234-5678',
  level: 'courses',
  startingPoint: 'other-area',
  knowsGoal: true,
  careerId: 'eixo-prova',
  reminderTime: '19:30',
  discoveryAnswers: [],
  method: 'email',
  email: 'bia@nortly.dev',
  password: 'segredo123',
};

it('starts public with every privacy flag on', async () => {
  const { agent } = await onboardedAgent(testApp);
  const profile = profileOverviewSchema.parse((await agent.get('/profile').expect(200)).body);
  expect(Object.values(profile.privacy).every(Boolean)).toBe(true);
  expect(profile).toMatchObject({
    plan: 'free',
    preview: { careerName: 'Back-end', level: 1, streakDays: 0, xpTotal: 0, xpToNextLevel: 100 },
    connections: { linkedin: null, github: null },
    maxNotificationsPerDay: 2,
  });
});

it('turns the display flag off when a provider is disconnected', async () => {
  const { agent } = await onboardedAgent(testApp);
  const connected = connectionsSchema.parse(
    (await agent.post('/profile/connections/linkedin').expect(200)).body,
  );
  expect(connected.linkedin).toBe('linkedin.com/in/ana');
  await agent.delete('/profile/connections/linkedin').expect(200);
  const profile = profileOverviewSchema.parse((await agent.get('/profile').expect(200)).body);
  expect(profile.connections.linkedin).toBeNull();
  expect(profile.privacy.showLinkedin).toBe(false);
});

it('persists a partial privacy patch', async () => {
  const { agent } = await onboardedAgent(testApp);
  const privacy = privacySettingsSchema.parse(
    (await agent.patch('/profile/privacy').send({ showRanking: false }).expect(200)).body,
  );
  expect(privacy).toMatchObject({ showRanking: false, showAvatar: true, showCareer: true });
  const profile = profileOverviewSchema.parse((await agent.get('/profile').expect(200)).body);
  expect(profile.privacy.showRanking).toBe(false);
});

it('rejects a non boolean privacy flag', async () => {
  const { agent } = await onboardedAgent(testApp);
  const res = await agent.patch('/profile/privacy').send({ showAvatar: 'no' }).expect(422);
  expect(res.body).toMatchObject({ code: 'invalid_body' });
});

it('validates the about form and trims the job title', async () => {
  const { agent } = await onboardedAgent(testApp);
  const invalidSituation = await agent
    .patch('/profile/about')
    .send({ situation: 'astronaut', jobTitle: 'x' })
    .expect(422);
  expect(invalidSituation.body).toMatchObject({ code: 'invalid_about' });
  const tooLong = await agent
    .patch('/profile/about')
    .send({ situation: 'studying', jobTitle: 'a'.repeat(81) })
    .expect(422);
  expect(tooLong.body).toMatchObject({ code: 'invalid_about' });
  const saved = profileOverviewSchema.parse(
    (
      await agent
        .patch('/profile/about')
        .send({ situation: 'studying', jobTitle: '  Analista  ' })
        .expect(200)
    ).body,
  );
  expect(saved).toMatchObject({ situation: 'studying', jobTitle: 'Analista' });
});

it('falls back to the onboarding starting point as the situation', async () => {
  await testApp.request().post('/onboarding/register').send(registration).expect(200);
  const agent = await signIn(testApp, 'bia@nortly.dev', 'segredo123');
  const profile = profileOverviewSchema.parse((await agent.get('/profile').expect(200)).body);
  expect(profile.situation).toBe('other-area');
});

it('answers 404 for an unknown provider and 401 without a session', async () => {
  const { agent } = await onboardedAgent(testApp);
  const res = await agent.post('/profile/connections/twitter').expect(404);
  expect(res.body).toMatchObject({ code: 'not_found' });
  await testApp.request().get('/profile').expect(401);
});
