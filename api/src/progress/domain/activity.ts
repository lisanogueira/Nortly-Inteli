import { addDays } from '../../common/sao-paulo-time';

export type ActivityLevel = 0 | 1 | 2 | 3;

const maxLevel = 3;

function levelOf(count: number): ActivityLevel {
  if (count >= maxLevel) return 3;
  if (count === 2) return 2;
  return count === 1 ? 1 : 0;
}

export function activityLevels(
  countsByDay: Map<string, number>,
  today: string,
  windowDays: number,
): ActivityLevel[] {
  return Array.from({ length: windowDays }, (_, offset) =>
    levelOf(countsByDay.get(addDays(today, offset - (windowDays - 1))) ?? 0),
  );
}
