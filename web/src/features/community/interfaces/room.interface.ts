import type { CareerId } from './post.interface';

export type RoomSlot = 'now' | 'tonight' | 'tomorrow';
export type RoomDay = 'today' | 'tomorrow';
export type FocusMinutes = 25 | 50;
export type RoomListStatus = 'live' | 'scheduled' | 'full';
export type RoomStatus = RoomListStatus | 'cancelled';

export interface RoomSummary {
  id: string;
  name: string;
  careerId: CareerId;
  time: string;
  day: RoomDay;
  slot: RoomSlot;
  focusMinutes: FocusMinutes;
  status: RoomListStatus;
  studyingCount: number;
  interestedCount: number;
  reminded: boolean;
  joined: boolean;
  capacity: number;
}

export interface Participant {
  id: string;
  name: string;
  isMentor: boolean;
  isMe: boolean;
  minutes: number;
  avatarUrl: string | null;
}

export interface RoomSession {
  joinedAt: string;
  streakCounted: boolean;
}

export interface RoomDetail {
  id: string;
  name: string;
  careerId: CareerId;
  time: string;
  day: RoomDay;
  focusMinutes: FocusMinutes;
  capacity: number;
  status: RoomStatus;
  creatorName: string;
  isCreator: boolean;
  participants: Participant[];
  interested: { id: string; name: string }[];
  reminded: boolean;
  focusEndsAt: string;
  streakMinutes: number;
  session: RoomSession | null;
}

export interface NewRoomInput {
  name: string;
  careerId: CareerId;
  day: RoomDay;
  time: string;
  focusMinutes: FocusMinutes;
}

export interface StudyMinutesResult {
  streakCounted: boolean;
  streakDays: number;
}
