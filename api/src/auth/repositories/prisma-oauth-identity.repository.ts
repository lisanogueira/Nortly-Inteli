import { Injectable } from '@nestjs/common';
import type { Tx } from '../../database/tx';
import type {
  NewOAuthIdentity,
  OAuthIdentityRepository,
} from '../interfaces/oauth-identity.repository';
import type { OAuthProviderName } from '../interfaces/oauth-provider';

@Injectable()
export class PrismaOAuthIdentityRepository implements OAuthIdentityRepository {
  async findUserId(tx: Tx, provider: OAuthProviderName, subject: string): Promise<string | null> {
    const identity = await tx.oAuthIdentity.findUnique({
      where: { provider_subject: { provider, subject } },
      select: { userId: true },
    });
    return identity?.userId ?? null;
  }

  async existsForUser(tx: Tx, userId: string, provider: OAuthProviderName): Promise<boolean> {
    const count = await tx.oAuthIdentity.count({ where: { userId, provider } });
    return count > 0;
  }

  async link(tx: Tx, identity: NewOAuthIdentity): Promise<void> {
    await tx.oAuthIdentity.create({ data: identity });
  }

  async deleteForUser(tx: Tx, userId: string): Promise<void> {
    await tx.oAuthIdentity.deleteMany({ where: { userId } });
  }
}
