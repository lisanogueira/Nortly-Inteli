import { Module } from '@nestjs/common';
import { AuthModule } from '../auth';
import { CLOCK, systemClock } from '../common/clock';
import { CommunityModule } from '../community';
import { ContentModule } from '../content';
import { NotificationsModule } from '../notifications';
import { ProgressModule } from '../progress';
import { SettingsModule } from '../settings';
import { RoomsController } from './controllers/rooms.controller';
import { ROOM_PRESENCE_REPOSITORY } from './interfaces/room-presence.repository';
import { ROOM_REMINDER_REPOSITORY } from './interfaces/room-reminder.repository';
import { ROOM_REPOSITORY } from './interfaces/room.repository';
import { PrismaRoomPresenceRepository } from './repositories/prisma-room-presence.repository';
import { PrismaRoomReminderRepository } from './repositories/prisma-room-reminder.repository';
import { PrismaRoomRepository } from './repositories/prisma-room.repository';
import { RoomAccess } from './room-access';
import { RoomEraser } from './room-eraser';
import { RoomFacts } from './room-facts';
import { RoomViews } from './room-views';
import { CancelRoomUseCase } from './use-cases/cancel-room.use-case';
import { CreateRoomUseCase } from './use-cases/create-room.use-case';
import { GetRoomUseCase } from './use-cases/get-room.use-case';
import { JoinRoomUseCase } from './use-cases/join-room.use-case';
import { LeaveRoomUseCase } from './use-cases/leave-room.use-case';
import { ListRoomsUseCase } from './use-cases/list-rooms.use-case';
import { NotifyStartingRoomsUseCase } from './use-cases/notify-starting-rooms.use-case';
import { RecordRoomMinutesUseCase } from './use-cases/record-room-minutes.use-case';
import { ToggleRoomReminderUseCase } from './use-cases/toggle-room-reminder.use-case';

@Module({
  imports: [
    AuthModule,
    CommunityModule,
    ProgressModule,
    ContentModule,
    NotificationsModule,
    SettingsModule,
  ],
  controllers: [RoomsController],
  providers: [
    { provide: ROOM_REPOSITORY, useClass: PrismaRoomRepository },
    { provide: ROOM_PRESENCE_REPOSITORY, useClass: PrismaRoomPresenceRepository },
    { provide: ROOM_REMINDER_REPOSITORY, useClass: PrismaRoomReminderRepository },
    { provide: CLOCK, useValue: systemClock },
    RoomAccess,
    RoomViews,
    RoomFacts,
    RoomEraser,
    ListRoomsUseCase,
    CreateRoomUseCase,
    GetRoomUseCase,
    ToggleRoomReminderUseCase,
    CancelRoomUseCase,
    JoinRoomUseCase,
    LeaveRoomUseCase,
    RecordRoomMinutesUseCase,
    NotifyStartingRoomsUseCase,
  ],
  exports: [RoomFacts, RoomEraser, NotifyStartingRoomsUseCase],
})
export class RoomsModule {}
