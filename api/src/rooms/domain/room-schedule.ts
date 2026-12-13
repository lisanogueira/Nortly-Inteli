import { dayKey, timeKey } from '../../common/sao-paulo-time';

const millisecondsPerMinute = 60_000;

export type RoomPhase = 'scheduled' | 'live' | 'ended';

export function roomEndsAt(startsAt: Date, liveMinutes: number): Date {
  return new Date(startsAt.getTime() + liveMinutes * millisecondsPerMinute);
}

export function roomPhase(startsAt: Date, now: Date, liveMinutes: number): RoomPhase {
  if (now.getTime() < startsAt.getTime()) return 'scheduled';
  return now.getTime() < roomEndsAt(startsAt, liveMinutes).getTime() ? 'live' : 'ended';
}

export function focusEndsAt(
  startsAt: Date,
  focusMinutes: number,
  now: Date,
  liveMinutes: number,
): Date {
  const block = focusMinutes * millisecondsPerMinute;
  const ends = roomEndsAt(startsAt, liveMinutes);
  if (now.getTime() < startsAt.getTime()) return new Date(startsAt.getTime() + block);
  const elapsedBlocks = Math.floor((now.getTime() - startsAt.getTime()) / block);
  const blockEnd = new Date(startsAt.getTime() + (elapsedBlocks + 1) * block);
  return blockEnd.getTime() > ends.getTime() ? ends : blockEnd;
}

export function roomLabel(
  startsAt: Date,
  now: Date,
): { day: 'today' | 'tomorrow'; time: string; slot: 'now' | 'tonight' | 'tomorrow' } {
  const day = dayKey(startsAt) > dayKey(now) ? 'tomorrow' : 'today';
  const time = timeKey(startsAt).replace(':', 'h');
  if (day === 'tomorrow') return { day, time, slot: 'tomorrow' };
  const live = startsAt.getTime() <= now.getTime();
  return { day, time, slot: live ? 'now' : 'tonight' };
}

export function listStatus(
  phase: RoomPhase,
  studyingCount: number,
  capacity: number,
  joined: boolean,
): 'live' | 'scheduled' | 'full' {
  if (phase === 'scheduled') return 'scheduled';
  return !joined && studyingCount >= capacity ? 'full' : 'live';
}
