import type { ActivityLevel } from '@/shared/ui/activity-grid';

export type HistoryKind = 'task' | 'timer' | 'bonus' | 'stage';

export interface HistoryEntry {
  id: string;
  date: string;
  kind: HistoryKind;
  title: string;
  detail: string;
  xp: number;
}

export interface ProgressXp {
  total: number;
  level: number;
  progressPercent: number;
  toNextLevel: number;
}

export interface ProgressStreak {
  current: number;
  record: number;
  countedToday: boolean;
}

export interface StreakBonus {
  xp: number;
  everyDays: number;
  received: boolean;
  daysToNext: number;
}

export interface ProgressOverview {
  today: string;
  xp: ProgressXp;
  streak: ProgressStreak;
  activity: ActivityLevel[];
  bonus: StreakBonus;
  timerMinutes: number;
  history: HistoryEntry[];
}

export interface TimerCompletion {
  streakCounted: boolean;
  streakDays: number;
  bonusXp: number;
}

export interface HistoryDay {
  date: string;
  label: string;
  entries: HistoryEntry[];
}
