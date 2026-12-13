import type { BlockRepository } from '../../src/community/interfaces/block.repository';

interface StoredBlock {
  blockerId: string;
  blockedId: string;
  at: Date;
}

export class FakeBlockRepository implements BlockRepository {
  readonly blocks: StoredBlock[] = [];

  insertIfAbsent(_tx: unknown, blockerId: string, blockedId: string, at: Date): Promise<void> {
    const exists = this.blocks.some(
      (block) => block.blockerId === blockerId && block.blockedId === blockedId,
    );
    if (!exists) this.blocks.push({ blockerId, blockedId, at });
    return Promise.resolve();
  }

  blockedBy(_tx: unknown, blockerId: string): Promise<string[]> {
    return Promise.resolve(
      this.blocks
        .filter((block) => block.blockerId === blockerId)
        .sort((a, b) => a.at.getTime() - b.at.getTime())
        .map((block) => block.blockedId),
    );
  }

  remove(_tx: unknown, blockerId: string, blockedId: string): Promise<boolean> {
    const index = this.blocks.findIndex(
      (block) => block.blockerId === blockerId && block.blockedId === blockedId,
    );
    if (index < 0) return Promise.resolve(false);
    this.blocks.splice(index, 1);
    return Promise.resolve(true);
  }

  deleteInvolving(_tx: unknown, userId: string): Promise<void> {
    for (let index = this.blocks.length - 1; index >= 0; index -= 1) {
      const block = this.blocks[index];
      if (block?.blockerId === userId || block?.blockedId === userId) this.blocks.splice(index, 1);
    }
    return Promise.resolve();
  }
}
