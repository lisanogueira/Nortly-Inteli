import type { Tx } from '../../database/tx';

export interface CatalogDraftRecord {
  id: string;
  careerId: string;
  basedOnRevisionId: string | null;
  sourceMentorTrailId: string | null;
  content: unknown;
  version: number;
  createdBy: string;
  updatedBy: string;
  createdAt: Date;
  updatedAt: Date;
  discardedAt: Date | null;
}

export interface NewCatalogDraft {
  id: string;
  careerId: string;
  basedOnRevisionId: string | null;
  sourceMentorTrailId: string | null;
  content: unknown;
  createdBy: string;
  at: Date;
}

export interface CatalogDraftSave {
  id: string;
  expectedVersion: number;
  content: unknown;
  updatedBy: string;
  at: Date;
}

export interface CatalogDraftClose {
  id: string;
  expectedVersion: number;
  by: string;
  at: Date;
}

export interface CatalogDraftRepository {
  insert(tx: Tx, draft: NewCatalogDraft): Promise<CatalogDraftRecord>;
  find(tx: Tx, id: string): Promise<CatalogDraftRecord | null>;
  lock(tx: Tx, id: string): Promise<void>;
  listOpen(tx: Tx, careerId: string): Promise<CatalogDraftRecord[]>;
  findBySourceTrail(tx: Tx, trailId: string): Promise<CatalogDraftRecord | null>;
  save(tx: Tx, change: CatalogDraftSave): Promise<CatalogDraftRecord | null>;
  close(tx: Tx, change: CatalogDraftClose): Promise<CatalogDraftRecord | null>;
}

export const CATALOG_DRAFT_REPOSITORY = Symbol('CATALOG_DRAFT_REPOSITORY');
