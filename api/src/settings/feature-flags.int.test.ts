import { createTestApp, type TestApp } from '../../test/app';
import { seedTestCatalog } from '../../test/catalog';
import { pdfWithText } from '../../test/pdf';
import { onboardedAgent } from '../../test/trail';
import { latestResumeAnalysisSchema } from '../ai-tools/dtos/ai-tools.dto';
import { DatabaseService } from '../database/database.service';
import type { FeatureFlagKey } from './domain/feature-flag-catalog';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

function setFlag(key: FeatureFlagKey, enabled: boolean) {
  return testApp.app
    .get(DatabaseService)
    .transaction((tx) => tx.featureFlag.update({ where: { key }, data: { enabled } }));
}

const roomBody = {
  name: 'Sala da noite',
  careerId: 'eixo-prova',
  day: 'tomorrow',
  time: '19:30',
  focusMinutes: 25,
};

function expectDisabled(feature: FeatureFlagKey) {
  return (res: { body: unknown }) => {
    expect(res.body).toMatchObject({ code: 'feature_disabled', details: { feature } });
  };
}

it('refuses a new resume analysis and keeps the saved one readable', async () => {
  const { agent } = await onboardedAgent(testApp);
  const pdf = pdfWithText('Experiencia: 3 anos. Projetos: API com 40% menos latencia. Formacao.');
  await agent.post('/ai/resume/analyses').attach('file', pdf, 'curriculo.pdf').expect(201);
  await setFlag('resume_analysis', false);
  await agent
    .post('/ai/resume/analyses')
    .attach('file', pdf, 'curriculo.pdf')
    .expect(403)
    .expect(expectDisabled('resume_analysis'));
  const latest = latestResumeAnalysisSchema.parse(
    (await agent.get('/ai/resume/analyses/latest').expect(200)).body,
  );
  expect(latest.analysis).not.toBeNull();
});

it('refuses a new interview but lets a started one finish', async () => {
  const { agent } = await onboardedAgent(testApp);
  const started = await agent.post('/ai/interviews').expect(201);
  await setFlag('interview', false);
  await agent.post('/ai/interviews').expect(403).expect(expectDisabled('interview'));
  const answers = (started.body as { questions: { id: string }[] }).questions.map((question) => ({
    questionId: question.id,
    durationSeconds: 1,
    autoSent: false,
    repeats: 0,
  }));
  await agent
    .post(`/ai/interviews/${(started.body as { id: string }).id}/complete`)
    .send({ answers })
    .expect(200);
});

it('refuses a new room', async () => {
  const { agent } = await onboardedAgent(testApp);
  await setFlag('room_creation', false);
  await agent
    .post('/community/rooms')
    .send(roomBody)
    .expect(403)
    .expect(expectDisabled('room_creation'));
  await setFlag('room_creation', true);
  await agent.post('/community/rooms').send(roomBody).expect(201);
});
