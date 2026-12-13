import { Injectable } from '@nestjs/common';
import type { Tx } from '../../database/tx';
import type { WaitlistEntryRecord, WaitlistRepository } from '../interfaces/waitlist.repository';

@Injectable()
export class PrismaWaitlistRepository implements WaitlistRepository {
  async add(tx: Tx, entry: WaitlistEntryRecord): Promise<void> {
    await tx.careerWaitlistEntry.createMany({ data: [entry], skipDuplicates: true });
  }
}
