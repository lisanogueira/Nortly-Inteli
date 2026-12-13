import { Body, Controller, Get, HttpCode, HttpStatus, Inject, Param, Post } from '@nestjs/common';
import { ClsService } from 'nestjs-cls';
import { getPrincipal } from '../../common/principal-context';
import { RateLimit } from '../../common/rate-limit.decorator';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { rateLimits } from '../../config/rate-limits';
import {
  roomBodySchema,
  type Ok,
  type RemindResult,
  type RoomBody,
  type RoomDetail,
  type RoomList,
  type RoomSummary,
  type StudyMinutesResult,
} from '../dtos/room.dto';
import { CancelRoomUseCase } from '../use-cases/cancel-room.use-case';
import { CreateRoomUseCase } from '../use-cases/create-room.use-case';
import { GetRoomUseCase } from '../use-cases/get-room.use-case';
import { JoinRoomUseCase } from '../use-cases/join-room.use-case';
import { LeaveRoomUseCase } from '../use-cases/leave-room.use-case';
import { ListRoomsUseCase } from '../use-cases/list-rooms.use-case';
import { RecordRoomMinutesUseCase } from '../use-cases/record-room-minutes.use-case';
import { ToggleRoomReminderUseCase } from '../use-cases/toggle-room-reminder.use-case';

const invalidRoom = { code: 'invalid_room', message: 'Invalid room' };

@Controller('community/rooms')
export class RoomsController {
  constructor(
    @Inject(ClsService) private readonly cls: ClsService,
    @Inject(ListRoomsUseCase) private readonly listRooms: ListRoomsUseCase,
    @Inject(CreateRoomUseCase) private readonly createRoom: CreateRoomUseCase,
    @Inject(GetRoomUseCase) private readonly getRoom: GetRoomUseCase,
    @Inject(ToggleRoomReminderUseCase) private readonly toggleReminder: ToggleRoomReminderUseCase,
    @Inject(CancelRoomUseCase) private readonly cancelRoom: CancelRoomUseCase,
    @Inject(JoinRoomUseCase) private readonly joinRoom: JoinRoomUseCase,
    @Inject(LeaveRoomUseCase) private readonly leaveRoom: LeaveRoomUseCase,
    @Inject(RecordRoomMinutesUseCase) private readonly recordMinutes: RecordRoomMinutesUseCase,
  ) {}

  @Get()
  list(): Promise<RoomList> {
    return this.listRooms.execute(getPrincipal(this.cls).userId);
  }

  @RateLimit(rateLimits.roomCreate)
  @Post()
  create(
    @Body(new ZodValidationPipe(roomBodySchema, invalidRoom)) body: RoomBody,
  ): Promise<RoomSummary> {
    return this.createRoom.execute(getPrincipal(this.cls).userId, body);
  }

  @Get(':roomId')
  detail(@Param('roomId') roomId: string): Promise<RoomDetail> {
    return this.getRoom.execute(getPrincipal(this.cls).userId, roomId);
  }

  @Post(':roomId/remind')
  @HttpCode(HttpStatus.OK)
  remind(@Param('roomId') roomId: string): Promise<RemindResult> {
    return this.toggleReminder.execute(getPrincipal(this.cls).userId, roomId);
  }

  @Post(':roomId/cancel')
  @HttpCode(HttpStatus.OK)
  cancel(@Param('roomId') roomId: string): Promise<Ok> {
    return this.cancelRoom.execute(getPrincipal(this.cls).userId, roomId);
  }

  @Post(':roomId/join')
  @HttpCode(HttpStatus.OK)
  join(@Param('roomId') roomId: string): Promise<RoomDetail> {
    return this.joinRoom.execute(getPrincipal(this.cls).userId, roomId);
  }

  @Post(':roomId/leave')
  @HttpCode(HttpStatus.OK)
  leave(@Param('roomId') roomId: string): Promise<Ok> {
    return this.leaveRoom.execute(getPrincipal(this.cls).userId, roomId);
  }

  @Post(':roomId/study-minutes')
  @HttpCode(HttpStatus.OK)
  minutes(@Param('roomId') roomId: string): Promise<StudyMinutesResult> {
    return this.recordMinutes.execute(getPrincipal(this.cls).userId, roomId);
  }
}
