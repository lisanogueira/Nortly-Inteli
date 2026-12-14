import type { Tx } from '../../database/tx';

export interface StickerUnlockRecord {
  stickerId: string;
  unlockedAt: Date;
  seenAt: Date | null;
}

export interface StickerUnlockRepository {
  list(tx: Tx, userId: string): Promise<StickerUnlockRecord[]>;
  insertMany(tx: Tx, userId: string, stickerIds: string[], unlockedAt: Date): Promise<void>;
  removeMany(tx: Tx, userId: string, stickerIds: string[]): Promise<void>;
  markSeen(tx: Tx, userId: string, stickerId: string, seenAt: Date): Promise<void>;
}

export const STICKER_UNLOCK_REPOSITORY = Symbol('STICKER_UNLOCK_REPOSITORY');
