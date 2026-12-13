import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import type { Tx } from '../../database/tx';
import type {
  MentorshipDecisionRecord,
  MentorshipDecisionRepository,
} from '../interfaces/mentorship-decision.repository';

const checklistSchema = z
  .object({
    linkedinMatches: z.boolean(),
    roleConfirmed: z.boolean(),
    motivationAdequate: z.boolean(),
  })
  .nullable();

interface DecisionRow extends Omit<MentorshipDecisionRecord, 'checklist'> {
  checklist: unknown;
}

function toRecord(row: DecisionRow): MentorshipDecisionRecord {
  return { ...row, checklist: checklistSchema.parse(row.checklist) };
}

@Injectable()
export class PrismaMentorshipDecisionRepository implements MentorshipDecisionRepository {
  async insert(tx: Tx, record: MentorshipDecisionRecord): Promise<void> {
    const { checklist, ...fields } = record;
    await tx.mentorshipDecision.create({
      data: { ...fields, ...(checklist === null ? {} : { checklist: { ...checklist } }) },
    });
  }

  async find(tx: Tx, id: string): Promise<MentorshipDecisionRecord | null> {
    const row = await tx.mentorshipDecision.findUnique({ where: { id } });
    return row ? toRecord(row) : null;
  }

  async listFor(tx: Tx, userId: string): Promise<MentorshipDecisionRecord[]> {
    const rows = await tx.mentorshipDecision.findMany({
      where: { userId },
      orderBy: [{ decidedAt: 'desc' }, { id: 'desc' }],
    });
    return rows.map(toRecord);
  }
}
