const timeZone = 'America/Sao_Paulo';
const millisecondsPerDay = 86_400_000;
const daysPerWeek = 7;

const dayFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const timeFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

const offsetFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone,
  timeZoneName: 'longOffset',
});

export interface WeekRange {
  start: Date;
  end: Date;
}

function offsetMilliseconds(instant: Date): number {
  const name = offsetFormatter.formatToParts(instant).find((part) => part.type === 'timeZoneName');
  const match = /GMT(?:([+-])(\d{2}):(\d{2}))?/.exec(name?.value ?? '');
  if (!match?.[1]) return 0;
  const sign = match[1] === '-' ? -1 : 1;
  return sign * (Number(match[2]) * 60 + Number(match[3])) * 60_000;
}

function utcMidnight(day: string): Date {
  return new Date(`${day}T00:00:00.000Z`);
}

export function dayKey(at: Date): string {
  return dayFormatter.format(at);
}

export function timeKey(at: Date): string {
  return timeFormatter.format(at);
}

export function addDays(day: string, amount: number): string {
  const moved = new Date(utcMidnight(day).getTime() + amount * millisecondsPerDay);
  return moved.toISOString().slice(0, 10);
}

export function startOfDay(day: string): Date {
  const midnight = utcMidnight(day);
  const first = new Date(midnight.getTime() - offsetMilliseconds(midnight));
  const second = new Date(midnight.getTime() - offsetMilliseconds(first));
  return second;
}

export function atDayTime(day: string, time: string): Date {
  const wallClock = new Date(`${day}T${time}:00.000Z`);
  const first = new Date(wallClock.getTime() - offsetMilliseconds(wallClock));
  return new Date(wallClock.getTime() - offsetMilliseconds(first));
}

export function weekRange(at: Date): WeekRange {
  const day = dayKey(at);
  const weekday = utcMidnight(day).getUTCDay();
  const monday = addDays(day, -((weekday + daysPerWeek - 1) % daysPerWeek));
  return { start: startOfDay(monday), end: startOfDay(addDays(monday, daysPerWeek)) };
}

export function previousWeekRange(at: Date): WeekRange {
  return weekRange(new Date(weekRange(at).start.getTime() - 1));
}

function lastDayOfMonth(year: number, monthIndex: number): number {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

export function addMonths(at: Date, months: number): Date {
  const [year = 0, month = 1, day = 1] = dayKey(at).split('-').map(Number);
  const target = new Date(Date.UTC(year, month - 1 + months, 1));
  const targetYear = target.getUTCFullYear();
  const targetMonth = target.getUTCMonth();
  const clampedDay = Math.min(day, lastDayOfMonth(targetYear, targetMonth));
  const targetDay = new Date(Date.UTC(targetYear, targetMonth, clampedDay))
    .toISOString()
    .slice(0, 10);
  const withinMinute = at.getTime() % 60_000;
  return new Date(atDayTime(targetDay, timeKey(at)).getTime() + withinMinute);
}

export function startOfMonth(at: Date): Date {
  return startOfDay(`${dayKey(at).slice(0, 7)}-01`);
}
