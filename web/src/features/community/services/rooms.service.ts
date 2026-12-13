import { http } from '@/shared/lib/http';
import type {
  NewRoomInput,
  RoomDetail,
  RoomSummary,
  StudyMinutesResult,
} from '../interfaces/room.interface';
import {
  remindResultSchema,
  roomDetailSchema,
  roomListSchema,
  roomSummarySchema,
  studyMinutesResultSchema,
} from '../schemas/room.schema';

export const roomsService = {
  async list(): Promise<RoomSummary[]> {
    const { data } = await http.get<unknown>('/community/rooms');
    return roomListSchema.parse(data).rooms;
  },
  async get(roomId: string): Promise<RoomDetail> {
    const { data } = await http.get<unknown>(`/community/rooms/${roomId}`);
    return roomDetailSchema.parse(data);
  },
  async create(input: NewRoomInput): Promise<RoomSummary> {
    const { data } = await http.post<unknown>('/community/rooms', input);
    return roomSummarySchema.parse(data);
  },
  async join(roomId: string): Promise<RoomDetail> {
    const { data } = await http.post<unknown>(`/community/rooms/${roomId}/join`);
    return roomDetailSchema.parse(data);
  },
  async leave(roomId: string): Promise<void> {
    await http.post(`/community/rooms/${roomId}/leave`);
  },
  async remind(roomId: string): Promise<boolean> {
    const { data } = await http.post<unknown>(`/community/rooms/${roomId}/remind`);
    return remindResultSchema.parse(data).reminded;
  },
  async cancel(roomId: string): Promise<void> {
    await http.post(`/community/rooms/${roomId}/cancel`);
  },
  async studyMinutes(roomId: string): Promise<StudyMinutesResult> {
    const { data } = await http.post<unknown>(`/community/rooms/${roomId}/study-minutes`);
    return studyMinutesResultSchema.parse(data);
  },
};
