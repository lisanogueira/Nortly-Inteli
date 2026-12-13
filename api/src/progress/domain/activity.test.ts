import { activityLevels } from './activity';

it('builds one capped level per day ending today', () => {
  const levels = activityLevels(
    new Map([
      ['2026-10-21', 5],
      ['2026-09-10', 2],
    ]),
    '2026-10-21',
    42,
  );
  expect(levels).toHaveLength(42);
  expect(levels.at(-1)).toBe(3);
  expect(levels.at(0)).toBe(2);
  expect(levels.at(1)).toBe(0);
});
