import { Injectable } from '@nestjs/common';
import type { Tx } from '../../database/tx';
import type {
  StickerUnlockRecord,
  StickerUnlockRepository,
} from '../interfaces/sticker-unlock.repository';

@Injectable()
export class PrismaStickerUnlockRepository implements StickerUnlockRepository {
  list(tx: Tx, userId: string): Promise<StickerUnlockRecord[]> {
    return tx.stickerUnlock.findMany({
      where: { userId },
      select: { stickerId: true, unlockedAt: true, seenAt: true },
    });
  }

  async insertMany(tx: Tx, userId: string, stickerIds: string[], unlockedAt: Date): Promise<void> {
    await tx.stickerUnlock.createMany({
      data: stickerIds.map((stickerId) => ({ userId, stickerId, unlockedAt })),
      skipDuplicates: true,
    });
  }

  async removeMany(tx: Tx, userId: string, stickerIds: string[]): Promise<void> {
    await tx.stickerUnlock.deleteMany({ where: { userId, stickerId: { in: stickerIds } } });
  }

  async markSeen(tx: Tx, userId: string, stickerId: string, seenAt: Date): Promise<void> {
    await tx.stickerUnlock.updateMany({
      where: { userId, stickerId, seenAt: null },
      data: { seenAt },
    });
  }
}
