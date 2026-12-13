import { addDays, dayKey, startOfDay, timeKey } from '../common/sao-paulo-time';
import type { SeedMentor } from './seed-mentors';
import type { SeedKit } from './seed-progress';
import type { SeedCompetitor, SeedPeople, SocialSeedKit } from './seed-social-kit';

const millisecondsPerMinute = 60_000;
const minutesPerHour = 60;
const anaRoomDaysAgo = 2;
const anaRoomStartHour = 20;
const anaRoomStayMinutes = 20;

interface RoomPlan {
  name: string;
  careerId: string;
  focusMinutes: 25 | 50;
  creator: string;
  startsInMinutes: number;
  joiners: number[];
  joinSpanMinutes: number;
  reminders: number[];
}

const plans: RoomPlan[] = [
  {
    name: 'Sala Cloud',
    careerId: 'eixo-perfil',
    focusMinutes: 25,
    creator: 'Júlia Prado',
    startsInMinutes: -20,
    joiners: [9, 10, 11, 12],
    joinSpanMinutes: 16,
    reminders: [],
  },
  {
    name: 'Sala Dados',
    careerId: 'eixo-projeto',
    focusMinutes: 50,
    creator: 'Diego Santos',
    startsInMinutes: -40,
    joiners: [0, 1, 2, 3, 4, 5, 6, 8],
    joinSpanMinutes: 30,
    reminders: [],
  },
  {
    name: 'Sala Back-end',
    careerId: 'eixo-prova',
    focusMinutes: 50,
    creator: 'Rafael Lima',
    startsInMinutes: 3 * minutesPerHour,
    joiners: [],
    joinSpanMinutes: 0,
    reminders: [13, 14],
  },
];

function alignedToMinute(at: Date): Date {
  return new Date(Math.floor(at.getTime() / millisecondsPerMinute) * millisecondsPerMinute);
}

function shifted(at: Date, minutes: number): Date {
  return new Date(at.getTime() + minutes * millisecondsPerMinute);
}

function formOf(startsAt: Date, createdAt: Date) {
  return {
    day: dayKey(startsAt) > dayKey(createdAt) ? ('tomorrow' as const) : ('today' as const),
    time: timeKey(startsAt),
  };
}

function byName<T extends { name: string }>(people: readonly T[], name: string): T {
  const found = people.find((person) => person.name === name);
  if (!found) throw new Error(`Seed person ${name} is missing`);
  return found;
}

export async function seedRooms(
  kit: SeedKit,
  social: SocialSeedKit,
  now: Date,
  people: SeedPeople,
): Promise<void> {
  for (const plan of plans) await seedPlan(kit, social, now, people, plan);
  await seedTomorrowRoom(kit, social, now, people.mentors);
  await seedAnaSession(kit, social, now, people);
}

async function seedPlan(
  kit: SeedKit,
  social: SocialSeedKit,
  now: Date,
  people: SeedPeople,
  plan: RoomPlan,
): Promise<void> {
  const startsAt = alignedToMinute(shifted(now, plan.startsInMinutes));
  const createdAt = plan.startsInMinutes > 0 ? now : shifted(startsAt, -30);
  kit.clock.set(createdAt);
  const room = await social.createRoom.execute(byName(people.mentors, plan.creator).id, {
    name: plan.name,
    careerId: plan.careerId,
    focusMinutes: plan.focusMinutes,
    ...formOf(startsAt, createdAt),
  });
  for (const [order, index] of plan.joiners.entries()) {
    const joiner: SeedCompetitor | undefined = people.competitors[index];
    if (!joiner) continue;
    const offset = Math.round((plan.joinSpanMinutes * order) / plan.joiners.length);
    kit.clock.set(shifted(startsAt, 1 + offset));
    await social.joinRoom.execute(joiner.id, room.id);
  }
  kit.clock.set(now);
  for (const index of plan.reminders) {
    const reminder = people.competitors[index];
    if (reminder) await social.remindRoom.execute(reminder.id, room.id);
  }
}

async function seedTomorrowRoom(
  kit: SeedKit,
  social: SocialSeedKit,
  now: Date,
  mentors: readonly SeedMentor[],
): Promise<void> {
  kit.clock.set(now);
  await social.createRoom.execute(byName(mentors, 'Carla Menezes').id, {
    name: 'Revisão de SQL',
    careerId: 'eixo-projeto',
    focusMinutes: 25,
    day: 'tomorrow',
    time: '19:30',
  });
}

async function seedAnaSession(
  kit: SeedKit,
  social: SocialSeedKit,
  now: Date,
  people: SeedPeople,
): Promise<void> {
  const day = addDays(dayKey(now), -anaRoomDaysAgo);
  const startsAt = shifted(startOfDay(day), anaRoomStartHour * minutesPerHour);
  const createdAt = shifted(startsAt, -20);
  kit.clock.set(createdAt);
  const room = await social.createRoom.execute(byName(people.mentors, 'Carla Menezes').id, {
    name: 'Sala da Carla',
    careerId: 'eixo-prova',
    focusMinutes: 25,
    day: 'today',
    time: timeKey(startsAt),
  });
  kit.clock.set(shifted(startsAt, 5));
  await social.joinRoom.execute(people.ana, room.id);
  kit.clock.set(shifted(startsAt, 5 + anaRoomStayMinutes));
  await social.recordMinutes.execute(people.ana, room.id);
  kit.clock.set(shifted(startsAt, 6 + anaRoomStayMinutes));
  await social.leaveRoom.execute(people.ana, room.id);
}
