import { Injectable } from '@nestjs/common';
import { jsonValueSchema } from '../../common/json';
import { lockFor } from '../../database/advisory-lock';
import { Prisma } from '../../database/generated/prisma/client';
import type { Tx } from '../../database/tx';
import type {
  IdempotencyRecord,
  IdempotencyRepository,
} from '../interfaces/idempotency.repository';

@Injectable()
export class PrismaIdempotencyRepository implements IdempotencyRepository {
  lock(tx: Tx, memberId: string, key: string): Promise<void> {
    return lockFor(tx, `idem:${memberId}:${key}`);
  }

  async find(tx: Tx, memberId: string, key: string): Promise<IdempotencyRecord | null> {
    const row = await tx.idempotencyRecord.findUnique({
      where: { memberId_key: { memberId, key } },
    });
    if (!row) return null;
    return { ...row, response: jsonValueSchema.parse(row.response) };
  }

  async insert(tx: Tx, record: IdempotencyRecord): Promise<void> {
    await tx.idempotencyRecord.create({
      data: { ...record, response: record.response ?? Prisma.JsonNull },
    });
  }

  async deleteCreatedBefore(tx: Tx, cutoff: Date): Promise<number> {
    const result = await tx.idempotencyRecord.deleteMany({ where: { createdAt: { lt: cutoff } } });
    return result.count;
  }
}
