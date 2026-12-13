import { Injectable } from '@nestjs/common';
import type { Tx } from '../../database/tx';
import type {
  MentorTrailDecisionRecord,
  MentorTrailDecisionRepository,
} from '../interfaces/mentor-trail-decision.repository';

@Injectable()
export class PrismaMentorTrailDecisionRepository implements MentorTrailDecisionRepository {
  async insert(tx: Tx, record: MentorTrailDecisionRecord): Promise<void> {
    await tx.mentorTrailDecision.create({ data: record });
  }

  find(tx: Tx, id: string): Promise<MentorTrailDecisionRecord | null> {
    return tx.mentorTrailDecision.findUnique({ where: { id } });
  }

  listFor(tx: Tx, trailId: string): Promise<MentorTrailDecisionRecord[]> {
    return tx.mentorTrailDecision.findMany({
      where: { trailId },
      orderBy: [{ decidedAt: 'desc' }, { id: 'desc' }],
    });
  }
}
