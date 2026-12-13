import type { Tx } from '../../database/tx';

export interface CareerAdminRecord {
  id: string;
  name: string;
  published: boolean;
  position: number;
  currentRevision: { id: string; number: number; publishedAt: Date } | null;
  enrolledCount: number;
  openDrafts: number;
}

export interface NewCareer {
  id: string;
  name: string;
  position: number;
}

export interface CatalogAdminRepository {
  nextPosition(tx: Tx): Promise<number>;
  create(tx: Tx, career: NewCareer): Promise<void>;
  setPublished(tx: Tx, careerId: string, published: boolean): Promise<boolean>;
  listCareers(tx: Tx): Promise<CareerAdminRecord[]>;
  findCareer(tx: Tx, careerId: string): Promise<CareerAdminRecord | null>;
  enrollmentsByRevision(tx: Tx, careerId: string): Promise<Map<string, number>>;
}

export const CATALOG_ADMIN_REPOSITORY = Symbol('CATALOG_ADMIN_REPOSITORY');
