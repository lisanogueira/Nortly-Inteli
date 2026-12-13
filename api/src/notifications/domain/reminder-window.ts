import { dayKey, timeKey } from '../../common/sao-paulo-time';

const millisecondsPerMinute = 60_000;
const minutesPerHour = 60;
const dayEnd = '24:00';

export interface ReminderWindow {
  day: string;
  from: string;
  to: string;
}

export function reminderWindow(at: Date, minutes: number): ReminderWindow {
  const day = dayKey(at);
  const earlier = new Date(at.getTime() - minutes * millisecondsPerMinute);
  return {
    day,
    from: dayKey(earlier) === day ? timeKey(earlier) : '00:00',
    to: timeKey(at),
  };
}

function addMinutes(time: string, minutes: number): string {
  const [hours = 0, mins = 0] = time.split(':').map(Number);
  const total = hours * minutesPerHour + mins + minutes;
  if (total >= 24 * minutesPerHour) return dayEnd;
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(Math.floor(total / minutesPerHour))}:${pad(total % minutesPerHour)}`;
}

export function inStreakRiskWindow(at: Date, riskTime: string, minutes: number): boolean {
  const now = timeKey(at);
  return riskTime <= now && now < addMinutes(riskTime, minutes);
}
