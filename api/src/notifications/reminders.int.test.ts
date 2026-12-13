import { createTestApp, type TestApp } from '../../test/app';
import { seedTestCatalog } from '../../test/catalog';
import { insertStudyDay, pushedToday } from '../../test/jobs';
import { markClosed } from '../../test/social';
import { onboardedAgent } from '../../test/trail';
import { addDays, atDayTime, dayKey } from '../common/sao-paulo-time';
import { DatabaseService } from '../database/database.service';
import { notificationCenterSchema } from './dtos/notifications.dto';
import { SendDailyRemindersUseCase } from './use-cases/send-daily-reminders.use-case';
import { WarnStreakRiskUseCase } from './use-cases/warn-streak-risk.use-case';

let testApp: TestApp;
const today = dayKey(new Date());

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

async function reminderUser(patch: Record<string, unknown> = { reminderTime: '19:30' }) {
  const person = await onboardedAgent(testApp);
  await person.agent.patch('/notifications/preferences').send(patch).expect(200);
  return person;
}

async function stored(agent: Awaited<ReturnType<typeof reminderUser>>['agent']) {
  const center = notificationCenterSchema.parse(
    (await agent.get('/notifications').expect(200)).body,
  );
  return center.items;
}

function runDaily(time: string): Promise<number> {
  return testApp.app.get(SendDailyRemindersUseCase).execute(atDayTime(today, time));
}

function runStreak(time: string): Promise<number> {
  return testApp.app.get(WarnStreakRiskUseCase).execute(atDayTime(today, time));
}

it('sends the daily reminder once inside the window and not outside it', async () => {
  const { agent } = await reminderUser();
  await runDaily('19:35');
  expect(await stored(agent)).toHaveLength(1);
  await runDaily('19:35');
  await runDaily('19:38');
  expect(await stored(agent)).toHaveLength(1);
  await runDaily('19:41');
  expect(await stored(agent)).toHaveLength(1);
});

it('does not remind before the window opens', async () => {
  const { agent } = await reminderUser();
  await runDaily('19:19');
  expect(await stored(agent)).toHaveLength(0);
});

it('skips users who already studied today', async () => {
  const { agent, user } = await reminderUser();
  await insertStudyDay(testApp, user.id, today);
  await runDaily('19:35');
  expect(await stored(agent)).toHaveLength(0);
});

it('respects the dailyReminder preference', async () => {
  const { agent } = await reminderUser({ reminderTime: '19:30', dailyReminder: false });
  await runDaily('19:35');
  expect(await stored(agent)).toHaveLength(0);
});

it('skips closed accounts', async () => {
  const { agent, user } = await reminderUser();
  await markClosed(testApp, user.id);
  await runDaily('19:35');
  const rows = await testApp.app
    .get(DatabaseService)
    .transaction((tx) => tx.notification.count({ where: { userId: user.id } }));
  expect(rows).toBe(0);
  expect(agent).toBeDefined();
});

it('uses the default time when nothing is configured', async () => {
  const { agent } = await onboardedAgent(testApp);
  await runDaily('19:35');
  expect(await stored(agent)).toHaveLength(1);
});

it('warns about streak risk for users who studied yesterday only', async () => {
  const risky = await reminderUser();
  const studiedToday = await reminderUser();
  const idle = await reminderUser();
  await insertStudyDay(testApp, risky.user.id, addDays(today, -1));
  await insertStudyDay(testApp, studiedToday.user.id, addDays(today, -1));
  await insertStudyDay(testApp, studiedToday.user.id, today);
  await runStreak('21:31');
  expect((await stored(risky.agent))[0]).toMatchObject({ kind: 'streak' });
  expect(await stored(studiedToday.agent)).toHaveLength(0);
  expect(await stored(idle.agent)).toHaveLength(0);
  await runStreak('21:45');
  expect(await stored(risky.agent)).toHaveLength(1);
});

it('keeps the reminder in the center without push once the daily quota is spent', async () => {
  const { agent, user } = await reminderUser();
  await testApp.app.get(DatabaseService).transaction(async (tx) => {
    for (const key of ['a', 'b']) {
      await tx.notification.create({
        data: {
          id: `01J0000000000000000000000${key}`.toLowerCase(),
          userId: user.id,
          kind: 'community',
          title: 't',
          body: 'b',
          dedupeKey: `seed:${key}`,
          createdAt: new Date(),
          pushedAt: new Date(),
        },
      });
    }
  });
  expect(await pushedToday(testApp, user.id)).toBe(2);
  await runDaily('19:35');
  const items = await stored(agent);
  expect(items.some((item) => item.kind === 'stage')).toBe(true);
  expect(await pushedToday(testApp, user.id)).toBe(2);
});
