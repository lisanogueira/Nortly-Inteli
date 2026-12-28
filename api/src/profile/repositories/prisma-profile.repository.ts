import { Injectable } from '@nestjs/common';
import { lockFor } from '../../database/advisory-lock';
import type { Tx } from '../../database/tx';
import type { ConnectionKind } from '../interfaces/connection-provider';
import type {
  AboutRecord,
  PrivacySettings,
  ProfileConnections,
  ProfileRecord,
  ProfileRepository,
} from '../interfaces/profile.repository';

export const privacySelect = {
  showAvatar: true,
  showCareer: true,
  showJobTitle: true,
  showLevelStreak: true,
  showStickers: true,
  showLinkedin: true,
  showGithub: true,
  showRanking: true,
} as const;

const connectionFlag = { linkedin: 'showLinkedin', github: 'showGithub' } as const;

interface ProfileRow {
  showAvatar: boolean;
  showCareer: boolean;
  showJobTitle: boolean;
  showLevelStreak: boolean;
  showStickers: boolean;
  showLinkedin: boolean;
  showGithub: boolean;
  showRanking: boolean;
  situation: string | null;
  jobTitle: string;
  targetCourse: string | null;
  linkedin: string | null;
  github: string | null;
}

function recordOf(
  userId: string,
  row: ProfileRow | null,
  startingPoint: string | null,
): ProfileRecord {
  return {
    userId,
    privacy: {
      showAvatar: row?.showAvatar ?? true,
      showCareer: row?.showCareer ?? true,
      showJobTitle: row?.showJobTitle ?? true,
      showLevelStreak: row?.showLevelStreak ?? true,
      showStickers: row?.showStickers ?? true,
      showLinkedin: row?.showLinkedin ?? true,
      showGithub: row?.showGithub ?? true,
      showRanking: row?.showRanking ?? false,
    },
    situation: row?.situation ?? startingPoint ?? null,
    jobTitle: row?.jobTitle ?? '',
    targetCourse: row?.targetCourse ?? null,
    connections: { linkedin: row?.linkedin ?? null, github: row?.github ?? null },
  };
}

@Injectable()
export class PrismaProfileRepository implements ProfileRepository {
  async find(tx: Tx, userId: string): Promise<ProfileRecord> {
    const records = await this.findMany(tx, [userId]);
    return records.get(userId) ?? recordOf(userId, null, null);
  }

  async findMany(tx: Tx, userIds: readonly string[]): Promise<Map<string, ProfileRecord>> {
    const ids = [...new Set(userIds)];
    const rows = await tx.profile.findMany({ where: { userId: { in: ids } } });
    const onboardings = await tx.onboardingProfile.findMany({
      where: { userId: { in: ids } },
      select: { userId: true, startingPoint: true },
    });
    const rowByUser = new Map(rows.map((row) => [row.userId, row]));
    const startingByUser = new Map(onboardings.map((row) => [row.userId, row.startingPoint]));
    return new Map(
      ids.map((id) => [
        id,
        recordOf(id, rowByUser.get(id) ?? null, startingByUser.get(id) ?? null),
      ]),
    );
  }

  async savePrivacy(
    tx: Tx,
    userId: string,
    patch: Partial<PrivacySettings>,
  ): Promise<PrivacySettings> {
    const row = await tx.profile.upsert({
      where: { userId },
      create: { userId, ...patch },
      update: patch,
      select: privacySelect,
    });
    return row;
  }

  async saveAbout(tx: Tx, userId: string, about: AboutRecord): Promise<void> {
    await tx.profile.upsert({
      where: { userId },
      create: { userId, ...about },
      update: about,
    });
  }

  async lockAvatar(tx: Tx, userId: string): Promise<void> {
    await lockFor(tx, `avatar:${userId}`);
  }

  async findAvatarKey(tx: Tx, userId: string): Promise<string | null> {
    const row = await tx.profile.findUnique({ where: { userId }, select: { avatarKey: true } });
    return row?.avatarKey ?? null;
  }

  async saveAvatarKey(tx: Tx, userId: string, key: string | null, at?: Date): Promise<void> {
    const stamp = at ? { updatedAt: at } : {};
    await tx.profile.upsert({
      where: { userId },
      create: { userId, avatarKey: key, ...stamp },
      update: { avatarKey: key, ...stamp },
    });
  }

  async saveConnection(
    tx: Tx,
    userId: string,
    kind: ConnectionKind,
    handle: string | null,
  ): Promise<ProfileConnections> {
    const flag = handle === null ? { [connectionFlag[kind]]: false } : {};
    const row = await tx.profile.upsert({
      where: { userId },
      create: { userId, [kind]: handle, ...flag },
      update: { [kind]: handle, ...flag },
      select: { linkedin: true, github: true },
    });
    return row;
  }
}
