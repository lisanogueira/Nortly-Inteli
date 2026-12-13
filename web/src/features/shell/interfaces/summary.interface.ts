import type { PlanTier } from '@/features/auth';

export interface NextTaskSummary {
  id: string;
  headline: string;
  minutes: number;
  xp: number;
}

export interface StudyRoomSummary {
  id: string;
  name: string;
  time: string;
  participants: number;
}

export interface RankingPreviewEntry {
  position: number;
  nickname: string;
  xp: number;
}

export interface ShellSummary {
  user: { name: string; avatarUrl: string | null };
  career: { id: string; name: string };
  streak: { current: number; record: number; atRisk: boolean };
  xp: {
    total: number;
    weekly: number;
    level: number;
    progressPercent: number;
    toNextLevel: number;
  };
  nextTask: NextTaskSummary | null;
  studyRoom: StudyRoomSummary | null;
  ranking: { top: RankingPreviewEntry[]; me: RankingPreviewEntry };
  plan: { tier: PlanTier; aiMonthlyLimit: number };
  unreadNotifications: number;
}
