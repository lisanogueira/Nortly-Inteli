import { Injectable } from '@nestjs/common';
import type { Tx } from '../../database/tx';
import type {
  NewRefreshToken,
  RefreshTokenRecord,
  RefreshTokenRepository,
} from '../interfaces/refresh-token.repository';

@Injectable()
export class PrismaRefreshTokenRepository implements RefreshTokenRepository {
  async create(tx: Tx, token: NewRefreshToken): Promise<void> {
    await tx.refreshToken.create({ data: token });
  }

  async findByHash(tx: Tx, hash: string): Promise<RefreshTokenRecord | null> {
    const rows = await tx.$queryRaw<RefreshTokenRecord[]>`
      select id,
             user_id as "userId",
             family_id as "familyId",
             expires_at as "expiresAt",
             revoked_at as "revokedAt",
             replaced_by as "replacedBy",
             rotated_at as "rotatedAt"
      from refresh_tokens
      where token_hash = ${hash}
      for update`;
    return rows[0] ?? null;
  }

  async rotate(tx: Tx, id: string, replacedBy: string, rotatedAt: Date): Promise<void> {
    await tx.refreshToken.update({ where: { id }, data: { replacedBy, rotatedAt } });
  }

  async revokeFamily(tx: Tx, familyId: string, at: Date): Promise<void> {
    await tx.refreshToken.updateMany({
      where: { familyId, revokedAt: null },
      data: { revokedAt: at },
    });
  }

  async revoke(tx: Tx, id: string, at: Date): Promise<void> {
    await tx.refreshToken.updateMany({
      where: { id, revokedAt: null },
      data: { revokedAt: at },
    });
  }

  async revokeAllForUser(tx: Tx, userId: string, at: Date): Promise<void> {
    await tx.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: at },
    });
  }

  async deleteExpired(tx: Tx, before: Date, limit: number): Promise<number> {
    return tx.$executeRaw`
      delete from refresh_tokens
      where id in (
        select id from refresh_tokens
        where expires_at < ${before}
        order by expires_at
        limit ${limit})`;
  }
}
