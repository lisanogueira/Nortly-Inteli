import { Inject, Injectable } from '@nestjs/common';
import { AppError, ConflictError, NotFoundError } from '../common/app-error';
import { newId } from '../common/ids';
import { productRules } from '../config/product-rules';
import type { Tx } from '../database/tx';
import {
  MODERATION_CASE_REPOSITORY,
  type CaseDecisionRecord,
  type CaseRecord,
  type CaseResolution,
  type ModerationCaseRepository,
} from './interfaces/moderation-case.repository';
import { ModerationCases } from './moderation-cases';

export interface CaseDecisionInput {
  caseId: string;
  version: number;
  action: string;
  resolution: CaseResolution;
  reason: string;
  actorId: string;
  sanctionId: string | null;
}

export interface CaseUndoInput {
  caseId: string;
  decisionId: string;
  version: number;
  actorId: string;
}

export interface CaseDecisionOutcome {
  record: CaseRecord;
  decision: CaseDecisionRecord;
}

export interface CaseUndoOutcome extends CaseDecisionOutcome {
  original: CaseDecisionRecord;
}

const millisecondsPerMinute = 60_000;
export const undoDecisionAction = 'undo';

function undoNotApplicable(): ConflictError {
  return new ConflictError('undo_not_applicable', 'The decision can no longer be undone');
}

export function staleCaseVersion(record: CaseRecord): AppError {
  return new AppError(409, 'stale_version', 'The case changed since it was loaded', {
    currentVersion: record.version,
    status: record.status,
  });
}

@Injectable()
export class ModerationCaseDecisions {
  constructor(
    @Inject(MODERATION_CASE_REPOSITORY) private readonly cases: ModerationCaseRepository,
    @Inject(ModerationCases) private readonly moderation: Pick<ModerationCases, 'require'>,
  ) {}

  async decide(tx: Tx, input: CaseDecisionInput, at: Date): Promise<CaseDecisionOutcome> {
    const current = await this.moderation.require(tx, input.caseId);
    if (current.status === 'resolved') {
      throw new ConflictError('case_resolved', 'The case was already resolved');
    }
    if (current.version !== input.version) throw staleCaseVersion(current);
    const record = await this.cases.resolve(tx, {
      id: current.id,
      expectedVersion: input.version,
      resolution: input.resolution,
      resolvedAt: at,
    });
    if (!record) throw staleCaseVersion(await this.moderation.require(tx, input.caseId));
    const decision: CaseDecisionRecord = {
      id: newId(),
      caseId: record.id,
      action: input.action,
      reason: input.reason,
      actorId: input.actorId,
      resultingVersion: record.version,
      compensatesId: null,
      sanctionId: input.sanctionId,
      decidedAt: at,
    };
    await this.cases.insertDecision(tx, decision);
    return { record, decision };
  }

  async undo(tx: Tx, input: CaseUndoInput, at: Date): Promise<CaseUndoOutcome> {
    const original = await this.cases.findDecision(tx, input.decisionId);
    if (original?.caseId !== input.caseId) {
      throw new NotFoundError('Decision not found', 'decision_not_found');
    }
    const current = await this.moderation.require(tx, input.caseId);
    if (original.action === undoDecisionAction) throw undoNotApplicable();
    const until =
      original.decidedAt.getTime() + productRules.adminUndoMinutes * millisecondsPerMinute;
    if (at.getTime() > until) throw new ConflictError('undo_expired', 'The undo window is over');
    if (current.status !== 'resolved' || current.version !== original.resultingVersion) {
      throw undoNotApplicable();
    }
    if (current.version !== input.version) throw staleCaseVersion(current);
    await this.cases.lockTarget(tx, { type: current.targetType, id: current.targetId });
    if (await this.cases.findOpenFor(tx, { type: current.targetType, id: current.targetId })) {
      throw undoNotApplicable();
    }
    const record = await this.cases.reopen(tx, {
      id: current.id,
      expectedVersion: current.version,
    });
    if (!record) throw staleCaseVersion(await this.moderation.require(tx, input.caseId));
    const decision: CaseDecisionRecord = {
      id: newId(),
      caseId: record.id,
      action: undoDecisionAction,
      reason: 'Decisão desfeita',
      actorId: input.actorId,
      resultingVersion: record.version,
      compensatesId: original.id,
      sanctionId: null,
      decidedAt: at,
    };
    await this.cases.insertDecision(tx, decision);
    return { record, decision, original };
  }
}
