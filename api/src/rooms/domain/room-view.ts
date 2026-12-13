export interface RoomSummaryView {
  id: string;
  name: string;
  careerId: string;
  time: string;
  day: 'today' | 'tomorrow';
  slot: 'now' | 'tonight' | 'tomorrow';
  focusMinutes: 25 | 50;
  status: 'live' | 'scheduled' | 'full';
  studyingCount: number;
  interestedCount: number;
  reminded: boolean;
  joined: boolean;
  capacity: number;
}

export interface RoomDetailView {
  id: string;
  name: string;
  careerId: string;
  time: string;
  day: 'today' | 'tomorrow';
  focusMinutes: 25 | 50;
  capacity: number;
  status: 'live' | 'scheduled' | 'full' | 'cancelled';
  creatorName: string;
  isCreator: boolean;
  participants: {
    id: string;
    name: string;
    avatarUrl: string | null;
    isMentor: boolean;
    isMe: boolean;
    minutes: number;
  }[];
  interested: { id: string; name: string }[];
  reminded: boolean;
  focusEndsAt: string;
  streakMinutes: number;
  session: { joinedAt: string; streakCounted: boolean } | null;
}
