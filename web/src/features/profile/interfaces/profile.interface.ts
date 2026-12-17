import type { StickerId } from '@/features/album';
import type { PlanTier } from '@/features/auth';

export type PrivacyKey =
  | 'showAvatar'
  | 'showCareer'
  | 'showJobTitle'
  | 'showLevelStreak'
  | 'showStickers'
  | 'showLinkedin'
  | 'showGithub'
  | 'showRanking';

export type PrivacySettings = Record<PrivacyKey, boolean>;

export type SituationId = 'studying' | 'other-area' | 'restarting' | 'first-contact';

export type ConnectionProvider = 'linkedin' | 'github';

export interface GithubConnectFormValues {
  handle: string;
}

export interface ConnectInput {
  handle: string;
}

export type ProfileConnections = Record<ConnectionProvider, string | null>;

export interface PrivacyPreview {
  careerName: string;
  level: number;
  streakDays: number;
  xpTotal: number;
  xpToNextLevel: number;
}

export type TargetCourseId =
  | 'adm-tech'
  | 'ciencia-computacao'
  | 'engenharia-computacao'
  | 'engenharia-software'
  | 'sistemas-informacao'
  | 'undecided';

export interface ProfileOverview {
  name: string;
  avatarUrl: string | null;
  plan: PlanTier;
  privacy: PrivacySettings;
  preview: PrivacyPreview;
  situation: SituationId | null;
  jobTitle: string;
  targetCourse: TargetCourseId | null;
  connections: ProfileConnections;
  maxNotificationsPerDay: number;
}

export interface PrivacyChange {
  key: PrivacyKey;
  value: boolean;
}

export interface AboutInput {
  situation: SituationId;
  jobTitle: string;
  targetCourse: TargetCourseId | null;
}

export interface AboutFormValues {
  situation: SituationId | null;
  jobTitle: string;
  targetCourse: TargetCourseId | null;
}

export type StickerGroup = 'habit' | 'study' | 'community' | 'ai';

export interface UnlockedSticker {
  id: StickerId;
  group: StickerGroup;
}

export interface StickerShelf {
  unlocked: UnlockedSticker[];
  total: number;
}
