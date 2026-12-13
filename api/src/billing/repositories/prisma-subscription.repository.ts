import { Injectable } from '@nestjs/common';
import { lockFor } from '../../database/advisory-lock';
import type { Tx } from '../../database/tx';
import type {
  SubscriptionRecord,
  SubscriptionRepository,
} from '../interfaces/subscription.repository';

const subscriptionFields = {
  id: true,
  userId: true,
  method: true,
  cardLast4: true,
  priceCents: true,
  startedAt: true,
  renewsAt: true,
  cancelAtPeriodEnd: true,
  endedAt: true,
} as const;

@Injectable()
export class PrismaSubscriptionRepository implements SubscriptionRepository {
  findActive(tx: Tx, userId: string): Promise<SubscriptionRecord | null> {
    return tx.subscription.findFirst({
      where: { userId, endedAt: null },
      orderBy: [{ startedAt: 'desc' }, { id: 'desc' }],
      select: subscriptionFields,
    });
  }

  create(
    tx: Tx,
    record: Omit<SubscriptionRecord, 'cancelAtPeriodEnd' | 'endedAt'>,
  ): Promise<SubscriptionRecord> {
    return tx.subscription.create({ data: record, select: subscriptionFields });
  }

  setCancelAtPeriodEnd(tx: Tx, id: string, value: boolean): Promise<SubscriptionRecord> {
    return tx.subscription.update({
      where: { id },
      data: { cancelAtPeriodEnd: value },
      select: subscriptionFields,
    });
  }

  listDue(tx: Tx, at: Date): Promise<SubscriptionRecord[]> {
    return tx.subscription.findMany({
      where: { endedAt: null, renewsAt: { lte: at }, user: { closedAt: null } },
      orderBy: [{ renewsAt: 'asc' }, { id: 'asc' }],
      select: subscriptionFields,
    });
  }

  async renew(tx: Tx, id: string, from: Date, to: Date): Promise<boolean> {
    const result = await tx.subscription.updateMany({
      where: { id, endedAt: null, renewsAt: from },
      data: { renewsAt: to },
    });
    return result.count > 0;
  }

  async end(tx: Tx, id: string, at: Date): Promise<void> {
    await tx.subscription.updateMany({ where: { id, endedAt: null }, data: { endedAt: at } });
  }

  lockUser(tx: Tx, userId: string): Promise<void> {
    return lockFor(tx, `billing:${userId}`);
  }
}
