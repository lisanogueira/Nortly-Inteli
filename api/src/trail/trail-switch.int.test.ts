import { createTestApp, type TestApp } from '../../test/app';
import { seedTestCatalog } from '../../test/catalog';
import { answersFor } from '../../test/catalog-data';
import { publishRevisionWith } from '../../test/catalog-revisions';
import { createUser, signIn } from '../../test/session';
import { onboardedAgent } from '../../test/trail';
import { albumSchema } from '../album/dtos/album.dto';
import { DatabaseService } from '../database/database.service';
import { progressOverviewSchema } from '../progress/dtos/progress.dto';
import { quizResultSchema } from './dtos/task.dto';
import { trailCareersSchema, trailCompletionSchema, trailSchema } from './dtos/trail.dto';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

type Agent = Awaited<ReturnType<typeof onboardedAgent>>['agent'];

async function complete(agent: Agent, id: string) {
  const res = await agent
    .post(`/tasks/${id}/complete`)
    .send({ answers: answersFor(id, 3) })
    .expect(200);
  return quizResultSchema.parse(res.body);
}

function switchTo(agent: Agent, careerId: string) {
  return agent.post('/trail/switch').send({ careerId });
}

async function careersOf(agent: Agent) {
  return trailCareersSchema.parse((await agent.get('/trail/careers').expect(200)).body).careers;
}

async function progressOf(agent: Agent) {
  return progressOverviewSchema.parse((await agent.get('/progress').expect(200)).body);
}

it('switches and comes back where the person stopped', async () => {
  const { agent } = await onboardedAgent(testApp);
  await complete(agent, 'be-t1');
  await switchTo(agent, 'eixo-perfil').expect(200);
  await complete(agent, 'cl-t1');
  await publishRevisionWith(testApp.app.get(DatabaseService), {
    careerId: 'eixo-prova',
    number: 2,
    stages: [
      {
        id: 'r2-s1',
        lineageId: 'be-s1',
        tasks: [
          { id: 'r2-t1', lineageId: 'be-t1', xp: 30 },
          { id: 'r2-new', lineageId: 'r2-new', xp: 25 },
        ],
      },
    ],
  });
  const before = await progressOf(agent);
  const res = await switchTo(agent, 'eixo-prova').expect(200);
  const trail = trailSchema.parse(res.body);
  expect(trail.tasks.map((task) => [task.id, task.status])).toEqual([
    ['r2-t1', 'done'],
    ['r2-new', 'current'],
  ]);
  const after = await progressOf(agent);
  expect(after.xp.total).toBe(before.xp.total);
  expect(after.streak).toEqual(before.streak);
  const album = albumSchema.parse((await agent.get('/album').expect(200)).body);
  expect(album.stickers.find((sticker) => sticker.id === 'first-task')?.unlocked).toBe(true);
  const careers = await careersOf(agent);
  expect(careers.find((career) => career.id === 'eixo-prova')).toMatchObject({ active: true });
  expect(careers.find((career) => career.id === 'eixo-perfil')).toMatchObject({
    active: false,
    completedStages: 1,
  });
});

it('lists careers in position order without unpublished ones', async () => {
  const { agent } = await onboardedAgent(testApp);
  expect((await careersOf(agent)).map((career) => career.id)).toEqual([
    'eixo-prova',
    'eixo-perfil',
  ]);
});

it('rejects unknown and unpublished careers', async () => {
  const { agent } = await onboardedAgent(testApp);
  for (const careerId of ['nope', 'simulado-adaptativo']) {
    const res = await switchTo(agent, careerId).expect(404);
    expect(res.body).toMatchObject({ code: 'career_not_found' });
  }
  await switchTo(agent, '').expect(422);
});

it('requires onboarding', async () => {
  await createUser(testApp, { email: 'sem-matricula@nortly.dev' });
  const agent = await signIn(testApp, 'sem-matricula@nortly.dev');
  const list = await agent.get('/trail/careers').expect(409);
  expect(list.body).toMatchObject({ code: 'onboarding_required' });
  const change = await switchTo(agent, 'eixo-perfil').expect(409);
  expect(change.body).toMatchObject({ code: 'onboarding_required' });
});

it('is idempotent for the active career', async () => {
  const { agent } = await onboardedAgent(testApp);
  const current = (await agent.get('/trail').expect(200)).body as unknown;
  const res = await switchTo(agent, 'eixo-prova').expect(200);
  expect(res.body).toEqual(current);
});

it('keeps an unpublished active career only for its people', async () => {
  const ana = await onboardedAgent(testApp, { email: 'ana@nortly.dev' });
  const bia = await onboardedAgent(testApp, { email: 'bia@nortly.dev', careerId: 'eixo-perfil' });
  await testApp.app
    .get(DatabaseService)
    .transaction((tx) =>
      tx.career.update({ where: { id: 'eixo-prova' }, data: { published: false } }),
    );
  expect((await careersOf(ana.agent)).map((career) => career.id)).toEqual([
    'eixo-prova',
    'eixo-perfil',
  ]);
  expect((await careersOf(bia.agent)).map((career) => career.id)).toEqual(['eixo-perfil']);
  await switchTo(ana.agent, 'eixo-perfil').expect(200);
  const back = await switchTo(ana.agent, 'eixo-prova').expect(404);
  expect(back.body).toMatchObject({ code: 'career_not_found' });
});

it('serializes concurrent switches', async () => {
  const { agent, user } = await onboardedAgent(testApp);
  const [first, second] = await Promise.all([
    switchTo(agent, 'eixo-perfil'),
    switchTo(agent, 'eixo-perfil'),
  ]);
  expect([first.status, second.status]).toEqual([200, 200]);
  const rows = await testApp.app
    .get(DatabaseService)
    .transaction((tx) => tx.trailEnrollment.findMany({ where: { userId: user.id } }));
  expect(rows.map((row) => row.careerId)).toEqual(['eixo-perfil']);
});

it('switches to a finished career', async () => {
  const { agent } = await onboardedAgent(testApp);
  await switchTo(agent, 'eixo-perfil').expect(200);
  await complete(agent, 'cl-t1');
  await switchTo(agent, 'eixo-prova').expect(200);
  const res = await switchTo(agent, 'eixo-perfil').expect(200);
  expect(trailSchema.parse(res.body).career.id).toBe('eixo-perfil');
  await agent.get('/trail').expect(200);
  const completion = trailCompletionSchema.parse(
    (await agent.get('/trail/completion').expect(200)).body,
  );
  expect(completion.career.id).toBe('eixo-perfil');
});
