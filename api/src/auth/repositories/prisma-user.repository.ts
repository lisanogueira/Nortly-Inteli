import { Injectable } from '@nestjs/common';
import { normalizeEmail } from '../../common/email';
import type { Tx } from '../../database/tx';
import type {
  NewUser,
  OnboardingChange,
  UserRecord,
  UserRepository,
} from '../interfaces/user.repository';

const select = {
  id: true,
  email: true,
  name: true,
  phone: true,
  passwordHash: true,
  provider: true,
  role: true,
  onboardingCompletedAt: true,
} as const;

@Injectable()
export class PrismaUserRepository implements UserRepository {
  findById(tx: Tx, id: string): Promise<UserRecord | null> {
    return tx.user.findUnique({ where: { id }, select });
  }

  findByEmail(tx: Tx, email: string): Promise<UserRecord | null> {
    return tx.user.findUnique({ where: { email: normalizeEmail(email) }, select });
  }

  findByPhone(tx: Tx, phone: string): Promise<UserRecord | null> {
    return tx.user.findUnique({ where: { phone }, select });
  }

  applyOnboarding(tx: Tx, id: string, change: OnboardingChange): Promise<UserRecord> {
    return tx.user.update({
      where: { id },
      data: {
        name: change.name,
        phone: change.phone,
        onboardingCompletedAt: change.completedAt,
      },
      select,
    });
  }

  create(tx: Tx, user: NewUser): Promise<UserRecord> {
    return tx.user.create({
      data: {
        id: user.id,
        email: normalizeEmail(user.email),
        name: user.name,
        provider: user.provider,
        phone: user.phone ?? null,
        passwordHash: user.passwordHash ?? null,
        passwordChangedAt: user.passwordChangedAt ?? null,
        onboardingCompletedAt: user.onboardingCompletedAt ?? null,
        ...(user.role === undefined ? {} : { role: user.role }),
      },
      select,
    });
  }

  async close(tx: Tx, id: string, change: { email: string; closedAt: Date }): Promise<void> {
    await tx.user.update({
      where: { id },
      data: { email: change.email, phone: null, closedAt: change.closedAt },
    });
  }

  async changePassword(
    tx: Tx,
    id: string,
    change: { passwordHash: string; changedAt: Date },
  ): Promise<void> {
    await tx.user.update({
      where: { id },
      data: { passwordHash: change.passwordHash, passwordChangedAt: change.changedAt },
    });
  }

  async clearPassword(tx: Tx, id: string, changedAt: Date): Promise<void> {
    await tx.user.update({
      where: { id },
      data: { passwordHash: null, passwordChangedAt: changedAt },
    });
  }

  async isOpen(tx: Tx, id: string): Promise<boolean> {
    return (await tx.user.count({ where: { id, closedAt: null } })) > 0;
  }

  async findPasswordChangedAt(tx: Tx, id: string): Promise<Date | null> {
    const row = await tx.user.findUnique({ where: { id }, select: { passwordChangedAt: true } });
    return row?.passwordChangedAt ?? null;
  }

  async deleteClosedBefore(tx: Tx, cutoff: Date): Promise<number> {
    const result = await tx.user.deleteMany({ where: { closedAt: { lte: cutoff } } });
    return result.count;
  }
}
