import type { Tx } from '../../database/tx';
import type { ConnectionKind } from './connection-provider';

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

export interface ProfileConnections {
  linkedin: string | null;
  github: string | null;
}

export interface ProfileRecord {
  userId: string;
  privacy: PrivacySettings;
  situation: string | null;
  jobTitle: string;
  targetCourse: string | null;
  connections: ProfileConnections;
}

export interface AboutRecord {
  situation: string;
  jobTitle: string;
  targetCourse?: string | null;
}

export interface ProfileRepository {
  find(tx: Tx, userId: string): Promise<ProfileRecord>;
  findMany(tx: Tx, userIds: readonly string[]): Promise<Map<string, ProfileRecord>>;
  savePrivacy(tx: Tx, userId: string, patch: Partial<PrivacySettings>): Promise<PrivacySettings>;
  saveAbout(tx: Tx, userId: string, about: AboutRecord): Promise<void>;
  lockAvatar(tx: Tx, userId: string): Promise<void>;
  findAvatarKey(tx: Tx, userId: string): Promise<string | null>;
  saveAvatarKey(tx: Tx, userId: string, key: string | null, at?: Date): Promise<void>;
  saveConnection(
    tx: Tx,
    userId: string,
    kind: ConnectionKind,
    handle: string | null,
  ): Promise<ProfileConnections>;
}

export const PROFILE_REPOSITORY = Symbol('PROFILE_REPOSITORY');
