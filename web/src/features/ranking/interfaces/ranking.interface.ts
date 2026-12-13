export type RankingWeek = 'current' | 'last';

export interface RankingEntry {
  position: number;
  nickname: string;
  xp: number;
  isMe: boolean;
}

export interface RankingTarget {
  position: number;
  xpNeeded: number;
}

export interface WeeklyRanking {
  resetsAt: string;
  resetsInDays: number;
  top: RankingEntry[];
  me: RankingEntry;
  target: RankingTarget | null;
  nextTaskXp: number | null;
}
