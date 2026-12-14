import type {
  StickerUnlockRecord,
  StickerUnlockRepository,
} from '../../src/album/interfaces/sticker-unlock.repository';

export class FakeStickerUnlockRepository implements StickerUnlockRepository {
  readonly rows = new Map<string, StickerUnlockRecord>();
  inserts = 0;

  private key(userId: string, stickerId: string): string {
    return `${userId}:${stickerId}`;
  }

  list(_tx: unknown, userId: string): Promise<StickerUnlockRecord[]> {
    const prefix = `${userId}:`;
    return Promise.resolve(
      [...this.rows.entries()].filter(([key]) => key.startsWith(prefix)).map(([, row]) => row),
    );
  }

  insertMany(_tx: unknown, userId: string, stickerIds: string[], unlockedAt: Date): Promise<void> {
    for (const stickerId of stickerIds) {
      const key = this.key(userId, stickerId);
      if (this.rows.has(key)) continue;
      this.rows.set(key, { stickerId, unlockedAt, seenAt: null });
      this.inserts += 1;
    }
    return Promise.resolve();
  }

  removeMany(_tx: unknown, userId: string, stickerIds: string[]): Promise<void> {
    for (const stickerId of stickerIds) this.rows.delete(this.key(userId, stickerId));
    return Promise.resolve();
  }

  markSeen(_tx: unknown, userId: string, stickerId: string, seenAt: Date): Promise<void> {
    const row = this.rows.get(this.key(userId, stickerId));
    if (row?.seenAt === null) row.seenAt = seenAt;
    return Promise.resolve();
  }
}
