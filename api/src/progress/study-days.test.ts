import { fakeDatabase } from '../../test/fakes/database';
import { FakeStudyActivityRepository } from '../../test/fakes/study-activity-repository';
import { FakeXpEventRepository } from '../../test/fakes/xp-event-repository';
import { StudyDays } from './study-days';
import { XpLedger } from './xp-ledger';

const database = fakeDatabase();

function setup() {
  const activities = new FakeStudyActivityRepository();
  const ledger = new XpLedger(new FakeXpEventRepository());
  return { activities, ledger, studyDays: new StudyDays(activities, ledger) };
}

it('counts the Sao Paulo day for an activity at 23:30 local time', async () => {
  const { studyDays } = setup();
  const lateNight = new Date('2026-10-21T02:30:00Z');
  const nextNoon = new Date('2026-10-21T12:00:00Z');
  const first = await database.transaction((tx) =>
    studyDays.record(tx, 'u1', { kind: 'task', occurredAt: lateNight }),
  );
  const second = await database.transaction((tx) =>
    studyDays.record(tx, 'u1', { kind: 'task', occurredAt: nextNoon }),
  );
  expect(first).toEqual({ streakCounted: true, streakDays: 1, bonusXp: 0 });
  expect(second).toEqual({ streakCounted: true, streakDays: 2, bonusXp: 0 });
});

it('does not count the same day twice', async () => {
  const { studyDays } = setup();
  const noon = new Date('2026-10-21T12:00:00Z');
  await database.transaction((tx) =>
    studyDays.record(tx, 'u1', { kind: 'task', occurredAt: noon }),
  );
  const again = await database.transaction((tx) =>
    studyDays.record(tx, 'u1', { kind: 'timer', occurredAt: noon, activeSeconds: 900 }),
  );
  expect(again).toEqual({ streakCounted: false, streakDays: 1, bonusXp: 0 });
});

it('awards the seven-day bonus once', async () => {
  const { activities, ledger, studyDays } = setup();
  activities.addDays('u1', [
    '2026-10-15',
    '2026-10-16',
    '2026-10-17',
    '2026-10-18',
    '2026-10-19',
    '2026-10-20',
  ]);
  const noon = new Date('2026-10-21T12:00:00Z');
  const first = await database.transaction((tx) =>
    studyDays.record(tx, 'u1', { kind: 'task', occurredAt: noon }),
  );
  const second = await database.transaction((tx) =>
    studyDays.record(tx, 'u1', { kind: 'task', occurredAt: noon }),
  );
  expect(first).toEqual({ streakCounted: true, streakDays: 7, bonusXp: 100 });
  expect(second).toEqual({ streakCounted: false, streakDays: 7, bonusXp: 0 });
  expect((await database.transaction((tx) => ledger.totals(tx, 'u1', noon))).total).toBe(100);
});

it('stores the timer seconds on the activity', async () => {
  const { activities, studyDays } = setup();
  await database.transaction((tx) =>
    studyDays.record(tx, 'u1', {
      kind: 'timer',
      occurredAt: new Date('2026-10-21T12:00:00Z'),
      activeSeconds: 900,
    }),
  );
  expect(activities.activities[0]).toMatchObject({
    kind: 'timer',
    day: '2026-10-21',
    activeSeconds: 900,
  });
});

it('reads the streak as of a moment', async () => {
  const { activities, studyDays } = setup();
  activities.addDays('u1', ['2026-10-19', '2026-10-20']);
  const view = await database.transaction((tx) =>
    studyDays.streak(tx, 'u1', new Date('2026-10-21T12:00:00Z')),
  );
  expect(view).toMatchObject({ current: 2, countedToday: false, runStart: '2026-10-19' });
});
