import { Inject, Injectable } from '@nestjs/common';
import { AppError, NotFoundError } from '../common/app-error';
import { newId } from '../common/ids';
import type { Tx } from '../database/tx';
import {
  PARTNER_REPOSITORY,
  type PartnerRecord,
  type PartnerRepository,
} from './interfaces/partner.repository';

export interface PartnerCreation {
  name: string;
  url: string;
}

export interface PartnerUpdate {
  name?: string | undefined;
  url?: string | undefined;
  active?: boolean | undefined;
  expectedVersion: number;
}

export interface PartnerUpdateOutcome {
  before: PartnerRecord;
  after: PartnerRecord;
}

function partnerNotFound(): NotFoundError {
  return new NotFoundError('Partner not found', 'partner_not_found');
}

@Injectable()
export class Partners {
  constructor(@Inject(PARTNER_REPOSITORY) private readonly partners: PartnerRepository) {}

  create(tx: Tx, input: PartnerCreation, at: Date): Promise<PartnerRecord> {
    return this.partners.insert(tx, { id: newId(), ...input, createdAt: at });
  }

  list(tx: Tx): Promise<PartnerRecord[]> {
    return this.partners.list(tx);
  }

  async update(
    tx: Tx,
    partnerId: string,
    input: PartnerUpdate,
    at: Date,
  ): Promise<PartnerUpdateOutcome> {
    const before = await this.partners.findById(tx, partnerId);
    if (!before) throw partnerNotFound();
    const changed = await this.partners.changeIfVersion(tx, {
      id: partnerId,
      expectedVersion: input.expectedVersion,
      name: input.name,
      url: input.url,
      active: input.active,
      at,
    });
    const after = await this.partners.findById(tx, partnerId);
    if (!after) throw partnerNotFound();
    if (!changed) {
      throw new AppError(409, 'stale_version', 'The partner changed since it was loaded', {
        currentVersion: after.version,
        status: after.active ? 'active' : 'paused',
      });
    }
    return { before, after };
  }
}
