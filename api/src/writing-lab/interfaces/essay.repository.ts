import type { Tx } from '../../database/tx';
import type { EssayReview } from './essay-reviewer';

export interface EssayRecord {
  id: string;
  userId: string;
  promptId: string;
  title: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface EssayVersionRecord {
  id: string;
  essayId: string;
  number: number;
  text: string;
  wordCount: number;
  review: EssayReview | null;
  modelId: string | null;
  createdAt: Date;
  reviewedAt: Date | null;
}

export interface EssaySummaryRecord extends EssayRecord {
  versionCount: number;
  lastWordCount: number | null;
}

export interface NewVersion {
  id: string;
  essayId: string;
  text: string;
  wordCount: number;
  createdAt: Date;
}

export interface EssayRepository {
  create(tx: Tx, essay: EssayRecord): Promise<void>;
  findOwned(tx: Tx, userId: string, essayId: string): Promise<EssayRecord | null>;
  listByUser(tx: Tx, userId: string): Promise<EssaySummaryRecord[]>;
  versions(tx: Tx, essayId: string): Promise<EssayVersionRecord[]>;
  addVersion(tx: Tx, version: NewVersion): Promise<EssayVersionRecord>;
  saveReview(
    tx: Tx,
    versionId: string,
    review: EssayReview,
    modelId: string,
    at: Date,
  ): Promise<void>;
  reviewsSince(tx: Tx, userId: string, since: Date): Promise<number>;
}

export const ESSAY_REPOSITORY = Symbol('ESSAY_REPOSITORY');
