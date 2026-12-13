import { createTestApp, type TestApp } from '../../test/app';
import { seedTestCatalog } from '../../test/catalog';
import { onboardedAgent } from '../../test/trail';
import { connectionsSchema, profileOverviewSchema } from './dtos/profile.dto';
import { GITHUB_FETCHER, type GithubFetcher } from './interfaces/github-fetcher';

let testApp: TestApp;
let requested: string[];
let reply: () => Response;

const fetcher: GithubFetcher = (url) => {
  requested.push(url);
  return Promise.resolve(reply());
};

beforeEach(async () => {
  requested = [];
  reply = () => new Response(JSON.stringify({ login: 'Octo-Cat' }), { status: 200 });
  testApp = await createTestApp({ overrides: [{ provide: GITHUB_FETCHER, useValue: fetcher }] });
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

it('connects a typed github user and stores the canonical login', async () => {
  const { agent } = await onboardedAgent(testApp);
  const connected = connectionsSchema.parse(
    (await agent.post('/profile/connections/github').send({ handle: '@octo-cat' }).expect(200))
      .body,
  );
  expect(connected.github).toBe('@Octo-Cat');
  expect(requested).toEqual(['https://api.github.com/users/octo-cat']);
  const profile = profileOverviewSchema.parse((await agent.get('/profile').expect(200)).body);
  expect(profile.connections.github).toBe('@Octo-Cat');
  expect(profile.privacy.showGithub).toBe(true);
});

it('replaces the stored handle when another one is typed', async () => {
  const { agent } = await onboardedAgent(testApp);
  await agent.post('/profile/connections/github').send({ handle: 'octo-cat' }).expect(200);
  reply = () => new Response(JSON.stringify({ login: 'Other' }), { status: 200 });
  const replaced = connectionsSchema.parse(
    (await agent.post('/profile/connections/github').send({ handle: 'other' }).expect(200)).body,
  );
  expect(replaced.github).toBe('@Other');
});

it('answers 422 invalid_body for an invalid or missing handle without calling GitHub', async () => {
  const { agent } = await onboardedAgent(testApp);
  const invalid = await agent
    .post('/profile/connections/github')
    .send({ handle: 'not valid!' })
    .expect(422);
  expect(invalid.body).toMatchObject({ code: 'invalid_body' });
  await agent.post('/profile/connections/github').expect(422);
  expect(requested).toEqual([]);
});

it('answers 422 github_user_not_found when GitHub answers 404', async () => {
  const { agent } = await onboardedAgent(testApp);
  reply = () => new Response('{}', { status: 404 });
  const res = await agent.post('/profile/connections/github').send({ handle: 'ghost' }).expect(422);
  expect(res.body).toMatchObject({ code: 'github_user_not_found' });
});

it('answers 503 connections_unavailable when GitHub is rate limiting', async () => {
  const { agent } = await onboardedAgent(testApp);
  reply = () => new Response('{}', { status: 403 });
  const res = await agent.post('/profile/connections/github').send({ handle: 'octo' }).expect(503);
  expect(res.body).toMatchObject({ code: 'connections_unavailable' });
});

it('keeps linkedin working outside production without calling GitHub', async () => {
  const { agent } = await onboardedAgent(testApp);
  const connected = connectionsSchema.parse(
    (await agent.post('/profile/connections/linkedin').expect(200)).body,
  );
  expect(connected.linkedin).toBe('linkedin.com/in/ana');
  expect(requested).toEqual([]);
});
