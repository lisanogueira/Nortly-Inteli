import { Injectable } from '@nestjs/common';
import type { Tx } from '../../database/tx';
import type {
  NewPasswordResetToken,
  PasswordResetTokenRecord,
  PasswordResetTokenRepository,
} from '../interfaces/password-reset-token.repository';

@Injectable()
export class PrismaPasswordResetTokenRepository implements PasswordResetTokenRepository {
  async create(tx: Tx, token: NewPasswordResetToken): Promise<void> {
    await tx.passwordResetToken.create({ data: token });
  }

  findByHash(tx: Tx, tokenHash: string): Promise<PasswordResetTokenRecord | null> {
    return tx.passwordResetToken.findUnique({
      where: { tokenHash },
      select: { id: true, userId: true, expiresAt: true, usedAt: true },
    });
  }

  async markUsed(tx: Tx, id: string, at: Date): Promise<boolean> {
    const result = await tx.passwordResetToken.updateMany({
      where: { id, usedAt: null },
      data: { usedAt: at },
    });
    return result.count === 1;
  }

  async invalidateOpenForUser(tx: Tx, userId: string, at: Date): Promise<void> {
    await tx.passwordResetToken.updateMany({
      where: { userId, usedAt: null },
      data: { usedAt: at },
    });
  }
}
