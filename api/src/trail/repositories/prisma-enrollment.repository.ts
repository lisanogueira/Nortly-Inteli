import { Injectable } from '@nestjs/common';
import { lockFor } from '../../database/advisory-lock';
import type { Tx } from '../../database/tx';
import type { EnrollmentRecord, EnrollmentRepository } from '../interfaces/enrollment.repository';

@Injectable()
export class PrismaEnrollmentRepository implements EnrollmentRepository {
  async enroll(tx: Tx, userId: string, careerId: string, enrolledAt: Date): Promise<void> {
    await tx.trailEnrollment.createMany({
      data: [{ userId, careerId, enrolledAt }],
      skipDuplicates: true,
    });
  }

  lock(tx: Tx, userId: string): Promise<void> {
    return lockFor(tx, `trail-switch:${userId}`);
  }

  async switchCareer(tx: Tx, userId: string, careerId: string): Promise<void> {
    await tx.trailEnrollment.updateMany({ where: { userId }, data: { careerId } });
  }

  find(tx: Tx, userId: string): Promise<EnrollmentRecord | null> {
    return tx.trailEnrollment.findUnique({
      where: { userId },
      select: { careerId: true },
    });
  }

  async findCareerId(tx: Tx, userId: string): Promise<string | null> {
    const row = await tx.trailEnrollment.findUnique({
      where: { userId },
      select: { careerId: true },
    });
    return row?.careerId ?? null;
  }
}
