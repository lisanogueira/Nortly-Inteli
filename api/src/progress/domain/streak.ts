import { addDays } from '../../common/sao-paulo-time';

export interface StreakView {
  current: number;
  record: number;
  countedToday: boolean;
  runStart: string | null;
}

interface Run {
  start: string;
  end: string;
  length: number;
}

function runsOf(sortedDays: string[]): Run[] {
  const runs: Run[] = [];
  for (const day of sortedDays) {
    const last = runs.at(-1);
    if (last && addDays(last.end, 1) === day) {
      last.end = day;
      last.length += 1;
    } else {
      runs.push({ start: day, end: day, length: 1 });
    }
  }
  return runs;
}

export function streakOf(days: Iterable<string>, today: string): StreakView {
  const sorted = [...new Set(days)].sort();
  const runs = runsOf(sorted);
  const record = Math.max(0, ...runs.map((run) => run.length));
  const last = runs.at(-1);
  const alive = last !== undefined && (last.end === today || last.end === addDays(today, -1));
  return {
    current: alive ? last.length : 0,
    record,
    countedToday: sorted.includes(today),
    runStart: alive ? last.start : null,
  };
}
