import { streakOf } from './streak';

it('is empty without study days', () => {
  expect(streakOf([], '2026-10-21')).toEqual({
    current: 0,
    record: 0,
    countedToday: false,
    runStart: null,
  });
});

it('keeps the streak alive when the last day was yesterday', () => {
  expect(streakOf(['2026-10-20'], '2026-10-21')).toMatchObject({
    current: 1,
    countedToday: false,
    runStart: '2026-10-20',
  });
});

it('counts consecutive days ending today', () => {
  expect(streakOf(['2026-10-19', '2026-10-20', '2026-10-21'], '2026-10-21')).toMatchObject({
    current: 3,
    countedToday: true,
    runStart: '2026-10-19',
  });
});

it('shows zero when the last counted day is older than yesterday', () => {
  expect(streakOf(['2026-10-18', '2026-10-19'], '2026-10-21')).toMatchObject({
    current: 0,
    record: 2,
    runStart: null,
  });
});

it('keeps the record of an older longer run', () => {
  const days = ['2026-09-01', '2026-09-02', '2026-09-03', '2026-10-20', '2026-10-21'];
  expect(streakOf(days, '2026-10-21')).toMatchObject({ current: 2, record: 3 });
});

it('ignores duplicated days and unordered input', () => {
  expect(streakOf(['2026-10-21', '2026-10-20', '2026-10-21'], '2026-10-21')).toMatchObject({
    current: 2,
  });
});
