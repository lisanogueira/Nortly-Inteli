import { RoomAccess } from '../src/rooms/room-access';
import { RoomFacts } from '../src/rooms/room-facts';
import { RoomViews } from '../src/rooms/room-views';
import { CancelRoomUseCase } from '../src/rooms/use-cases/cancel-room.use-case';
import { CreateRoomUseCase } from '../src/rooms/use-cases/create-room.use-case';
import { GetRoomUseCase } from '../src/rooms/use-cases/get-room.use-case';
import { JoinRoomUseCase } from '../src/rooms/use-cases/join-room.use-case';
import { LeaveRoomUseCase } from '../src/rooms/use-cases/leave-room.use-case';
import { ListRoomsUseCase } from '../src/rooms/use-cases/list-rooms.use-case';
import { RecordRoomMinutesUseCase } from '../src/rooms/use-cases/record-room-minutes.use-case';
import { ToggleRoomReminderUseCase } from '../src/rooms/use-cases/toggle-room-reminder.use-case';
import { communityKit } from './community-setup';
import { FakeRoomPresenceRepository } from './fakes/room-presence-repository';
import { FakeRoomReminderRepository } from './fakes/room-reminder-repository';
import { FakeRoomRepository } from './fakes/room-repository';
import { settingsKit } from './settings-setup';

export function roomsKit() {
  const community = communityKit();
  const { flags, flagRepository } = settingsKit();
  const rooms = new FakeRoomRepository();
  const presences = new FakeRoomPresenceRepository();
  const reminders = new FakeRoomReminderRepository();
  const { database, clock, authors, moderation, content, studyDays } = community;
  const access = new RoomAccess(rooms, moderation);
  const views = new RoomViews(authors, moderation, presences, reminders);
  return {
    ...community,
    flags,
    flagRepository,
    rooms,
    presences,
    reminders,
    access,
    views,
    facts: new RoomFacts(rooms, presences, moderation),
    joinRoom: new JoinRoomUseCase(database, clock, access, presences, views),
    leaveRoom: new LeaveRoomUseCase(database, presences),
    recordMinutes: new RecordRoomMinutesUseCase(database, clock, rooms, presences, studyDays),
    listRooms: new ListRoomsUseCase(database, clock, rooms, moderation, views),
    createRoom: new CreateRoomUseCase(database, clock, rooms, reminders, content, views, flags),
    getRoom: new GetRoomUseCase(database, clock, access, views),
    toggleReminder: new ToggleRoomReminderUseCase(database, clock, access, reminders),
    cancelRoom: new CancelRoomUseCase(database, clock, access, rooms, presences),
  };
}

export const newRoomInput = {
  name: 'Sala de estudo',
  careerId: 'eixo-prova',
  day: 'today' as const,
  time: '19:30',
  focusMinutes: 25 as const,
};

export async function addRoom(
  kit: ReturnType<typeof roomsKit>,
  id: string,
  creatorId: string,
  startsInMinutes: number,
  overrides: { careerId?: string; capacity?: number } = {},
): Promise<void> {
  const now = kit.clock.now();
  await kit.rooms.create(null, {
    id,
    name: id,
    careerId: overrides.careerId ?? 'eixo-prova',
    creatorId,
    startsAt: new Date(now.getTime() + startsInMinutes * 60_000),
    focusMinutes: 25,
    capacity: overrides.capacity ?? 8,
    cancelledAt: null,
    createdAt: now,
  });
}
