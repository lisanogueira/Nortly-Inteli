import { bonusOf } from './bonus';

const streak = (current: number, runStart: string | null) => ({
  current,
  record: current,
  countedToday: true,
  runStart,
});

it('has not received a bonus on a fresh streak', () => {
  expect(bonusOf(streak(3, '2026-10-19'), [])).toEqual({
    xp: 100,
    everyDays: 7,
    received: false,
    daysToNext: 4,
  });
});

it('has received it when a bonus day falls inside the current run', () => {
  expect(bonusOf(streak(8, '2026-10-14'), ['2026-10-20'])).toMatchObject({
    received: true,
    daysToNext: 6,
  });
});

it('ignores bonus days from an older run', () => {
  expect(bonusOf(streak(2, '2026-10-20'), ['2026-09-10'])).toMatchObject({ received: false });
});

it('has nothing received without a streak', () => {
  expect(bonusOf(streak(0, null), ['2026-09-10'])).toMatchObject({
    received: false,
    daysToNext: 7,
  });
});
