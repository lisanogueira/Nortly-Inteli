import { createTestApp, type TestApp } from '../../test/app';
import { jpegDataUrl } from '../../test/avatar';
import { insertSubscription } from '../../test/billing';
import { seedTestCatalog } from '../../test/catalog';
import { answersFor } from '../../test/catalog-data';
import { decideOverHttp } from '../../test/mentorship';
import { pdfWithText } from '../../test/pdf';
import { insertRoom, minutesAgo } from '../../test/rooms';
import { signIn } from '../../test/session';
import { reviewerAgent } from '../../test/staff';
import { onboardedAgent } from '../../test/trail';
import { interviewSessionSchema } from '../ai-tools/dtos/ai-tools.dto';
import { postSchema } from '../community/dtos/post.dto';
import { DatabaseService } from '../database/database.service';
import { PurgeClosedAccountsUseCase } from './use-cases/purge-closed-accounts.use-case';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

const day = 86_400_000;

const registration = {
  nickname: 'Bia',
  phone: '(11) 91234-5678',
  level: 'courses',
  startingPoint: 'studying',
  knowsGoal: true,
  careerId: 'eixo-prova',
  reminderTime: '19:30',
  discoveryAnswers: [],
  method: 'email',
  email: 'bia@nortly.dev',
  password: 'segredo123',
};

interface ReferenceCount {
  table: string;
  column: string;
  count: number;
}

async function countReferences(userId: string): Promise<ReferenceCount[]> {
  const database = testApp.app.get(DatabaseService);
  return database.transaction(async (tx) => {
    const columns = await tx.$queryRaw<{ table_name: string; column_name: string }[]>`
      select kcu.table_name, kcu.column_name
      from information_schema.referential_constraints rc
      join information_schema.key_column_usage kcu on kcu.constraint_name = rc.constraint_name
      join information_schema.constraint_column_usage ccu
        on ccu.constraint_name = rc.unique_constraint_name
      where ccu.table_name = 'users'`;
    const counts: ReferenceCount[] = [];
    for (const { table_name, column_name } of columns) {
      const [row] = await tx.$queryRawUnsafe<{ count: bigint }[]>(
        `select count(*) as count from "${table_name}" where "${column_name}" = $1`,
        userId,
      );
      counts.push({ table: table_name, column: column_name, count: Number(row?.count) });
    }
    return counts;
  });
}

async function populate() {
  await testApp.request().post('/onboarding/register').send(registration).expect(200);
  const bia = await signIn(testApp, 'bia@nortly.dev', 'segredo123');
  const user = await testApp.app
    .get(DatabaseService)
    .transaction((tx) => tx.user.findUniqueOrThrow({ where: { email: 'bia@nortly.dev' } }));
  const ana = await onboardedAgent(testApp, { email: 'ana@nortly.dev', name: 'Ana' });
  const caio = await onboardedAgent(testApp, { email: 'caio@nortly.dev', name: 'Caio' });
  const reviewer = await reviewerAgent(testApp);

  await bia
    .post('/tasks/be-t1/complete')
    .send({ answers: answersFor('be-t1', 3) })
    .expect(200);
  await bia.post('/timer/complete').send({ activeSeconds: 900 }).expect(200);
  await bia.get('/album').expect(200);
  await bia.post('/stages/be-s1/recommendation/helped').send({ helped: true }).expect(200);
  await bia.post('/onboarding/careers/simulado-adaptativo/waitlist').expect(200);
  await bia.patch('/profile/privacy').send({ showRanking: false }).expect(200);
  await bia.patch('/notifications/preferences').send({ mentors: true }).expect(200);
  await bia
    .post('/mentorship/application')
    .send({
      linkedinUrl: 'linkedin.com/in/bia-souza',
      jobTitle: 'Analista',
      reason: 'Quero ajudar quem começa.',
      consent: true,
    })
    .expect(201);
  await decideOverHttp(reviewer, user.id, 'verified').expect(200);
  await bia
    .post('/mentorship/trail')
    .send({ name: 'Minha trilha', career: 'eixo-prova', steps: ['APIs'] })
    .expect(201);

  const biaPost = postSchema.parse(
    (await bia.post('/community/posts').send({ text: 'Da Bia', tag: 'duvida' }).expect(201)).body,
  );
  const anaPost = postSchema.parse(
    (await ana.agent.post('/community/posts').send({ text: 'Da Ana', tag: 'duvida' }).expect(201))
      .body,
  );
  await ana.agent
    .post(`/community/posts/${biaPost.id}/replies`)
    .send({ text: 'Resposta da Ana' })
    .expect(201);
  await bia.post(`/community/posts/${anaPost.id}/replies`).send({ text: 'Da Bia' }).expect(201);
  await bia.post(`/community/posts/${anaPost.id}/like`).expect(200);
  await ana.agent.post(`/community/posts/${biaPost.id}/like`).expect(200);
  await bia
    .post('/community/reports')
    .send({ targetType: 'post', targetId: anaPost.id, reason: 'spam' })
    .expect(201);
  await bia.post('/community/blocks').send({ userId: caio.user.id }).expect(201);
  await caio.agent.post('/community/blocks').send({ userId: user.id }).expect(201);

  await insertRoom(testApp, { creatorId: user.id, startsAt: minutesAgo(10) });
  const anaRoom = await insertRoom(testApp, { creatorId: ana.user.id, startsAt: minutesAgo(20) });
  const soonRoom = await insertRoom(testApp, {
    creatorId: ana.user.id,
    startsAt: new Date(Date.now() + 60 * 60_000),
  });
  await bia.post(`/community/rooms/${anaRoom}/join`).expect(200);
  await bia.post(`/community/rooms/${soonRoom}/remind`).expect(200);
  await insertSubscription(testApp, user.id);
  const pdf = pdfWithText('Experiencia: 3 anos. Projetos: API com 40% menos latencia. Formacao.');
  await bia.post('/ai/resume/analyses').attach('file', pdf, 'curriculo.pdf').expect(201);
  const session = interviewSessionSchema.parse((await bia.post('/ai/interviews').expect(201)).body);
  const answers = session.questions.map((question) => ({
    questionId: question.id,
    durationSeconds: 1,
    autoSent: false,
    repeats: 0,
  }));
  await bia.post(`/ai/interviews/${session.id}/complete`).send({ answers }).expect(200);
  await bia.put('/profile/avatar').send({ image: jpegDataUrl() }).expect(200);
  return { bia, user };
}

async function close(userId: string, closedAt: Date) {
  const database = testApp.app.get(DatabaseService);
  await database.transaction((tx) => tx.user.update({ where: { id: userId }, data: { closedAt } }));
}

it('leaves no row that points to the user after the purge', async () => {
  const { bia, user } = await populate();
  await bia.delete('/account').send({ confirmation: 'EXCLUIR' }).expect(200);
  const populated = (await countReferences(user.id)).filter((reference) => reference.count > 0);
  expect(new Set(populated.map((reference) => reference.table)).size).toBeGreaterThanOrEqual(15);
  await close(user.id, new Date(Date.now() - 31 * day));
  expect(await testApp.app.get(PurgeClosedAccountsUseCase).execute(new Date())).toBe(1);
  for (const reference of await countReferences(user.id)) {
    expect(reference).toEqual({ table: reference.table, column: reference.column, count: 0 });
  }
  const remaining = await testApp.app
    .get(DatabaseService)
    .transaction((tx) => tx.user.count({ where: { id: user.id } }));
  expect(remaining).toBe(0);
});

it('keeps an account closed for less than thirty days', async () => {
  const { bia, user } = await populate();
  await bia.delete('/account').send({ confirmation: 'EXCLUIR' }).expect(200);
  await close(user.id, new Date(Date.now() - 29 * day));
  expect(await testApp.app.get(PurgeClosedAccountsUseCase).execute(new Date())).toBe(0);
  const remaining = await testApp.app
    .get(DatabaseService)
    .transaction((tx) => tx.user.count({ where: { id: user.id } }));
  expect(remaining).toBe(1);
});
