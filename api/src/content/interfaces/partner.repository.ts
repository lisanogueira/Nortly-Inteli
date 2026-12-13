import type { Tx } from '../../database/tx';

export interface PartnerRecord {
  id: string;
  name: string;
  url: string;
  active: boolean;
  version: number;
  createdAt: Date;
  updatedAt: Date;
  materials: number;
}

export interface NewPartner {
  id: string;
  name: string;
  url: string;
  createdAt: Date;
}

export interface PartnerChange {
  id: string;
  expectedVersion: number;
  name?: string | undefined;
  url?: string | undefined;
  active?: boolean | undefined;
  at: Date;
}

export interface PartnerRepository {
  insert(tx: Tx, partner: NewPartner): Promise<PartnerRecord>;
  findById(tx: Tx, id: string): Promise<PartnerRecord | null>;
  list(tx: Tx): Promise<PartnerRecord[]>;
  changeIfVersion(tx: Tx, change: PartnerChange): Promise<boolean>;
}

export const PARTNER_REPOSITORY = Symbol('PARTNER_REPOSITORY');
