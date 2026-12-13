import { Inject, Injectable } from '@nestjs/common';
import { AccountAccess, isSanctionActive } from '../auth';
import { productRules } from '../config/product-rules';
import type { Tx } from '../database/tx';
import { ModerationCases, topReason } from '../moderation';
import { STAFF_MEMBER_REPOSITORY, type StaffMemberRepository } from '../staff';
import { caseDetailView, type CaseDetailView } from './domain/case-detail-view';

@Injectable()
export class CaseDetails {
  constructor(
    @Inject(ModerationCases)
    private readonly cases: Pick<ModerationCases, 'require' | 'decisions' | 'previousCases'>,
    @Inject(AccountAccess) private readonly access: Pick<AccountAccess, 'history'>,
    @Inject(STAFF_MEMBER_REPOSITORY)
    private readonly members: Pick<StaffMemberRepository, 'findByIds'>,
  ) {}

  async load(tx: Tx, caseId: string, now: Date): Promise<CaseDetailView> {
    const record = await this.cases.require(tx, caseId);
    const decisions = await this.cases.decisions(tx, caseId);
    const previousCases = await this.cases.previousCases(tx, record);
    const activeSanction = await this.activeSanction(tx, record.authorId, now);
    const members = await this.members.findByIds(tx, [
      ...new Set(decisions.map((decision) => decision.actorId)),
    ]);
    return caseDetailView(
      {
        record,
        topReason: topReason(record.reasons),
        previousCases,
        activeSanction,
        decisions,
        actorNames: new Map(members.map((member) => [member.id, member.name])),
      },
      now,
      productRules.adminUndoMinutes,
    );
  }

  private async activeSanction(tx: Tx, authorId: string | null, now: Date) {
    if (authorId === null) return null;
    const active = (await this.access.history(tx, authorId)).filter((sanction) =>
      isSanctionActive(sanction, now),
    );
    const ban = active.find((sanction) => sanction.kind === 'ban');
    const chosen = ban ?? active[0];
    return chosen ? { kind: chosen.kind, endsAt: chosen.endsAt } : null;
  }
}
