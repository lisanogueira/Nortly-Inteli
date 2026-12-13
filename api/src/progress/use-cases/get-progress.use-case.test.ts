import { FakeClock } from '../../../test/fakes/clock';
import { fakeDatabase } from '../../../test/fakes/database';
import { FakeStudyActivityRepository } from '../../../test/fakes/study-activity-repository';
import { FakeXpEventRepository } from '../../../test/fakes/xp-event-repository';
import { StudyDays } from '../study-days';
import { XpLedger, type XpAward } from '../xp-ledger';
import { GetProgressUseCase } from './get-progress.use-case';

const now = new Date('2026-10-21T15:00:00Z');

function grant(ledger: XpLedger, award: XpAward): Promise<boolean> {
  return fakeDatabase().transaction((tx) => ledger.award(tx, 'u1', award));
}

function setup() {
  const activities = new FakeStudyActivityRepository();
  const events = new FakeXpEventRepository();
  const ledger = new XpLedger(events);
  const useCase = new GetProgressUseCase(
    fakeDatabase(),
    new FakeClock(now),
    ledger,
    new StudyDays(activities, ledger),
    events,
    activities,
  );
  return { activities, events, ledger, useCase };
}

it('reports an empty overview for a new user', async () => {
  const { useCase } = setup();
  const overview = await useCase.execute('u1');
  expect(overview).toMatchObject({
    today: '2026-10-21',
    xp: { total: 0, level: 1, progressPercent: 0, toNextLevel: 100 },
    streak: { current: 0, record: 0, countedToday: false },
    bonus: { xp: 100, everyDays: 7, received: false, daysToNext: 7 },
    timerMinutes: 15,
    history: [],
  });
  expect(overview.activity).toEqual(Array.from({ length: 42 }, () => 0));
});

it('marks the bonus received only when its day is inside the current streak', async () => {
  const { activities, ledger, useCase } = setup();
  activities.addDays('u1', ['2026-10-19', '2026-10-20', '2026-10-21']);
  await grant(ledger, bonusAward('2026-09-01'));
  expect((await useCase.execute('u1')).bonus.received).toBe(false);
  await grant(ledger, bonusAward('2026-10-20'));
  expect((await useCase.execute('u1')).bonus.received).toBe(true);
});

it('mixes timers and xp events newest first', async () => {
  const { activities, ledger, useCase } = setup();
  activities.activities.push(
    timer('t1', '2026-10-21T13:00:00Z'),
    timer('t2', '2026-10-21T15:00:00Z'),
  );
  await grant(ledger, {
    kind: 'task',
    sourceId: 'task-1',
    title: 'Tarefa 1',
    detail: 'Tarefa · quiz 3 de 3',
    xp: 30,
    occurredAt: new Date('2026-10-21T14:00:00Z'),
  });
  const { history } = await useCase.execute('u1');
  expect(history.map((entry) => entry.kind)).toEqual(['timer', 'task', 'timer']);
  expect(history[0]).toMatchObject({
    date: '2026-10-21',
    title: 'Timer de estudo',
    detail: '15 min concluídos',
    xp: 0,
  });
  expect(history[1]).toMatchObject({ title: 'Tarefa 1', xp: 30 });
});

it('limits the history to fifty entries', async () => {
  const { activities, useCase } = setup();
  for (let index = 0; index < 60; index += 1) {
    activities.activities.push(timer(`t${index}`, '2026-10-21T13:00:00Z'));
  }
  expect((await useCase.execute('u1')).history).toHaveLength(50);
});

function timer(id: string, at: string) {
  return {
    id,
    userId: 'u1',
    kind: 'timer' as const,
    day: '2026-10-21',
    activeSeconds: 900,
    occurredAt: new Date(at),
  };
}

function bonusAward(day: string) {
  return {
    kind: 'bonus' as const,
    sourceId: day,
    title: 'Bônus de 7 dias',
    detail: 'Sequência completa',
    xp: 100,
    occurredAt: new Date(`${day}T15:00:00Z`),
  };
}
