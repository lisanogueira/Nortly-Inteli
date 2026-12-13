import { FakeClock } from '../../../test/fakes/clock';
import { fakeDatabase } from '../../../test/fakes/database';
import { FakeStudyActivityRepository } from '../../../test/fakes/study-activity-repository';
import { FakeXpEventRepository } from '../../../test/fakes/xp-event-repository';
import { StudyDays } from '../study-days';
import { XpLedger } from '../xp-ledger';
import { CompleteTimerUseCase } from './complete-timer.use-case';

function setup() {
  const activities = new FakeStudyActivityRepository();
  const events = new FakeXpEventRepository();
  const clock = new FakeClock(new Date('2026-10-21T15:00:00Z'));
  const studyDays = new StudyDays(activities, new XpLedger(events));
  return {
    activities,
    events,
    useCase: new CompleteTimerUseCase(fakeDatabase(), clock, studyDays),
  };
}

it('rejects a timer shorter than fifteen minutes', async () => {
  const { activities, useCase } = setup();
  await expect(useCase.execute('u1', 899)).rejects.toMatchObject({
    status: 422,
    code: 'timer_incomplete',
  });
  expect(activities.activities).toHaveLength(0);
});

it('records a completed timer without granting xp', async () => {
  const { activities, events, useCase } = setup();
  await expect(useCase.execute('u1', 900)).resolves.toEqual({
    streakCounted: true,
    streakDays: 1,
    bonusXp: 0,
  });
  expect(activities.activities[0]).toMatchObject({ kind: 'timer', activeSeconds: 900 });
  expect(events.events).toHaveLength(0);
});

it('does not count a second timer on the same day', async () => {
  const { useCase } = setup();
  await useCase.execute('u1', 900);
  await expect(useCase.execute('u1', 1200)).resolves.toMatchObject({
    streakCounted: false,
    streakDays: 1,
  });
});
