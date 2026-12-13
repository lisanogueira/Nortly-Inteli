import type { Tx } from '../../database/tx';

export type RemovableType = 'post' | 'reply' | 'room';

export interface RemovableTarget {
  type: RemovableType;
  id: string;
}

export interface ContentRemovalRepository {
  remove(tx: Tx, target: RemovableTarget, at: Date): Promise<boolean>;
  restore(tx: Tx, target: RemovableTarget): Promise<boolean>;
}

export const CONTENT_REMOVAL_REPOSITORY = Symbol('CONTENT_REMOVAL_REPOSITORY');
