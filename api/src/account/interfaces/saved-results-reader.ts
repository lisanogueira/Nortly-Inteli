import type { Tx } from '../../database/tx';

export type SavedResultKind = 'resume' | 'interview';

export interface SavedResultsReader {
  counts(tx: Tx, userId: string): Promise<{ resume: number; interview: number }>;
  clear(tx: Tx, userId: string, kind: SavedResultKind): Promise<void>;
}

export const SAVED_RESULTS_READER = Symbol('SAVED_RESULTS_READER');
