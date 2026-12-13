import { Injectable } from '@nestjs/common';
import type { Tx } from '../../database/tx';
import type {
  PersonSticker,
  PersonStickerRepository,
} from '../interfaces/person-sticker.repository';

@Injectable()
export class PrismaPersonStickerRepository implements PersonStickerRepository {
  async unlockedOf(tx: Tx, userId: string): Promise<PersonSticker[]> {
    const rows = await tx.stickerUnlock.findMany({
      where: { userId },
      orderBy: { unlockedAt: 'asc' },
      select: { stickerId: true, unlockedAt: true },
    });
    return rows.map((row) => ({ id: row.stickerId, unlockedAt: row.unlockedAt }));
  }
}
