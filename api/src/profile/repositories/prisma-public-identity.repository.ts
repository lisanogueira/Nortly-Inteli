import { Injectable } from '@nestjs/common';
import type { Tx } from '../../database/tx';
import type {
  IdentityFacts,
  PublicIdentityRepository,
} from '../interfaces/public-identity.repository';
import { privacySelect } from './prisma-profile.repository';

@Injectable()
export class PrismaPublicIdentityRepository implements PublicIdentityRepository {
  async facts(tx: Tx, userIds: readonly string[]): Promise<IdentityFacts[]> {
    const users = await tx.user.findMany({
      where: { id: { in: [...userIds] }, closedAt: null },
      select: {
        id: true,
        name: true,
        enrollment: { select: { careerId: true } },
        profile: { select: { ...privacySelect, avatarKey: true } },
      },
    });
    return users.map((user) => ({
      id: user.id,
      name: user.name,
      careerId: user.enrollment?.careerId ?? null,
      avatarKey: user.profile?.avatarKey ?? null,
      privacy: {
        showAvatar: user.profile?.showAvatar ?? true,
        showCareer: user.profile?.showCareer ?? true,
        showJobTitle: user.profile?.showJobTitle ?? true,
        showLevelStreak: user.profile?.showLevelStreak ?? true,
        showStickers: user.profile?.showStickers ?? true,
        showLinkedin: user.profile?.showLinkedin ?? true,
        showGithub: user.profile?.showGithub ?? true,
        showRanking: user.profile?.showRanking ?? false,
      },
    }));
  }
}
