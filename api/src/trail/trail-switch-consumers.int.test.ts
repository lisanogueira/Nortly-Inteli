import { createTestApp, type TestApp } from '../../test/app';
import { seedTestCatalog } from '../../test/catalog';
import { answersFor, testCareers, testInterviewQuestions } from '../../test/catalog-data';
import { carlaAgent } from '../../test/mentorship';
import { founderAgent } from '../../test/staff';
import { onboardedAgent } from '../../test/trail';
import { careerDetailSchema } from '../admin/dtos/admin-catalog.dto';
import { interviewSessionSchema } from '../ai-tools/dtos/ai-tools.dto';
import { albumSchema } from '../album/dtos/album.dto';
import { addDays, atDayTime, dayKey } from '../common/sao-paulo-time';
import { personProfileSchema } from '../community/dtos/people.dto';
import { postSchema } from '../community/dtos/post.dto';
import { initialRevisionId } from '../content/domain/initial-revision';
import { notificationCenterSchema } from '../notifications/dtos/notifications.dto';
import { SendDailyRemindersUseCase } from '../notifications/use-cases/send-daily-reminders.use-case';
import { profileOverviewSchema } from '../profile/dtos/profile.dto';
import { weeklyRankingSchema } from '../ranking/dtos/ranking.dto';
import { shellSummarySchema } from '../shell/dtos/summary.dto';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

async function switchedStudent(email = 'ana@nortly.dev') {
  const student = await onboardedAgent(testApp, { email, name: 'Ana' });
  await student.agent
    .post('/tasks/be-t1/complete')
    .send({ answers: answersFor('be-t1', 3) })
    .expect(200);
  await student.agent.post('/trail/switch').send({ careerId: 'eixo-perfil' }).expect(200);
  return student;
}

it('shows the new career in the shell summary', async () => {
  const { agent } = await switchedStudent();
  const summary = shellSummarySchema.parse((await agent.get('/me/summary').expect(200)).body);
  expect(summary.career.id).toBe('eixo-perfil');
  expect(summary.nextTask?.id).toBe('cl-t1');
});

it('shows the new career in the profile', async () => {
  const { agent } = await switchedStudent();
  const profile = profileOverviewSchema.parse((await agent.get('/profile').expect(200)).body);
  expect(profile.preview.careerName).toBe('Cloud');
});

it('shows the new career to other people', async () => {
  const mentor = await carlaAgent(testApp);
  const viewer = await onboardedAgent(testApp, { email: 'bia@nortly.dev', name: 'Bia' });
  await mentor.agent.post('/trail/switch').send({ careerId: 'eixo-perfil' }).expect(200);
  const profile = personProfileSchema.parse(
    (await viewer.agent.get(`/community/people/${mentor.user.id}`).expect(200)).body,
  );
  expect(profile).toMatchObject({ visibility: 'mentor', mentor: { careerId: 'eixo-perfil' } });
  const student = await switchedStudent('caio@nortly.dev');
  const post = postSchema.parse(
    (
      await student.agent
        .post('/community/posts')
        .send({ text: 'Mudei de trilha', tag: 'duvida' })
        .expect(201)
    ).body,
  );
  expect(post.author.careerId).toBe('eixo-perfil');
});

it('points the ranking next task to the new trail', async () => {
  const { agent } = await switchedStudent();
  const ranking = weeklyRankingSchema.parse((await agent.get('/ranking/weekly').expect(200)).body);
  const cloudXp = testCareers.find((career) => career.id === 'eixo-perfil')?.stages[0]?.tasks[0]
    ?.xp;
  expect(ranking.nextTaskXp).toBe(cloudXp);
});

it('keeps stickers earned on the previous trail', async () => {
  const { agent } = await switchedStudent();
  const album = albumSchema.parse((await agent.get('/album').expect(200)).body);
  expect(album.stickers.find((sticker) => sticker.id === 'first-task')?.unlocked).toBe(true);
});

it('draws interview questions from the new career', async () => {
  const { agent } = await switchedStudent();
  const session = interviewSessionSchema.parse(
    (await agent.post('/ai/interviews').expect(201)).body,
  );
  const cloudIds = testInterviewQuestions
    .filter((question) => question.careerId === 'eixo-perfil')
    .map((question) => question.id);
  expect(session.questions.length).toBeGreaterThan(0);
  for (const question of session.questions) expect(cloudIds).toContain(question.id);
});

it('moves the admin enrollment count', async () => {
  await switchedStudent();
  const founder = await founderAgent(testApp);
  const detailOf = async (careerId: string) =>
    careerDetailSchema.parse(
      (await founder.agent.get(`/admin/catalog/careers/${careerId}`).expect(200)).body,
    );
  const backEnd = await detailOf('eixo-prova');
  const cloud = await detailOf('eixo-perfil');
  expect(backEnd.revisions.find((row) => row.id === initialRevisionId('eixo-prova'))).toMatchObject(
    {
      enrolledCount: 0,
    },
  );
  expect(cloud.revisions.find((row) => row.id === initialRevisionId('eixo-perfil'))).toMatchObject({
    enrolledCount: 1,
  });
});

it('sends a single daily reminder', async () => {
  const { agent } = await switchedStudent();
  await agent.patch('/notifications/preferences').send({ reminderTime: '19:30' }).expect(200);
  const tomorrow = addDays(dayKey(new Date()), 1);
  const run = () =>
    testApp.app.get(SendDailyRemindersUseCase).execute(atDayTime(tomorrow, '19:35'));
  await run();
  await run();
  const center = notificationCenterSchema.parse(
    (await agent.get('/notifications').expect(200)).body,
  );
  expect(center.items).toHaveLength(1);
});
