import { Inject, Injectable } from '@nestjs/common';
import { AuditTrail } from '../audit';
import { AppError, ConflictError, NotFoundError, ValidationError } from '../common/app-error';
import { newId } from '../common/ids';
import { productRules } from '../config/product-rules';
import type { Tx } from '../database/tx';
import { Notifier, type PushMessage } from '../notifications';
import { decisionDedupeKey, decisionNotice } from './domain/decision-notices';
import { decisionIssues } from './domain/decision-rules';
import {
  MENTOR_TRAIL_REPOSITORY,
  type MentorTrailRepository,
  type TrailInReview,
} from './interfaces/mentor-trail.repository';
import {
  MENTORSHIP_DECISION_REPOSITORY,
  type MentorChecklist,
  type MentorshipDecisionKind,
  type MentorshipDecisionRecord,
  type MentorshipDecisionRepository,
} from './interfaces/mentorship-decision.repository';
import {
  MENTORSHIP_REPOSITORY,
  type MentorshipRecord,
  type MentorshipRepository,
  type MentorshipStatus,
  type PendingMentorship,
} from './interfaces/mentorship.repository';

export type ApplicationDecision = 'verified' | 'refused';

export interface DecisionActor {
  id: string;
  role: string | null;
  requestId: string | null;
}

export interface ApplicationDecisionInput {
  userId: string;
  decision: ApplicationDecision;
  reason: string | null;
  checklist: MentorChecklist | null;
  version: number;
  actor: DecisionActor;
}

export interface ApplicationUndoInput {
  userId: string;
  decisionId: string;
  version: number;
  actor: DecisionActor;
}

export interface DecisionOutcome {
  mentorship: MentorshipRecord;
  decision: MentorshipDecisionRecord;
  push: PushMessage | null;
}

interface Transition {
  record: MentorshipRecord;
  applicationId: string;
  from: MentorshipStatus;
  to: MentorshipStatus;
  kind: MentorshipDecisionKind;
  reason: string | null;
  checklist: MentorChecklist | null;
  compensatesId: string | null;
  action: string;
  actor: DecisionActor;
}

const millisecondsPerMinute = 60_000;

function staleVersion(record: MentorshipRecord): AppError {
  return new AppError(409, 'stale_version', 'The mentorship changed since it was loaded', {
    currentVersion: record.version,
    status: record.status,
  });
}

function undoNotApplicable(): ConflictError {
  return new ConflictError('undo_not_applicable', 'The decision can no longer be undone');
}

@Injectable()
export class MentorshipDecisions {
  constructor(
    @Inject(MENTORSHIP_REPOSITORY) private readonly mentorships: MentorshipRepository,
    @Inject(MENTOR_TRAIL_REPOSITORY) private readonly trails: MentorTrailRepository,
    @Inject(MENTORSHIP_DECISION_REPOSITORY)
    private readonly decisions: MentorshipDecisionRepository,
    @Inject(AuditTrail) private readonly audit: Pick<AuditTrail, 'record'>,
    @Inject(Notifier) private readonly notifier: Pick<Notifier, 'notify' | 'deliver'>,
  ) {}

  async pending(tx: Tx): Promise<{ mentorships: PendingMentorship[]; trails: TrailInReview[] }> {
    const mentorships = await this.mentorships.listPending(tx);
    const trails = await this.trails.listInReview(tx);
    return { mentorships, trails };
  }

  async application(tx: Tx, userId: string): Promise<MentorshipRecord> {
    const record = await this.mentorships.find(tx, userId);
    if (!record) throw new NotFoundError('Mentorship request not found', 'mentorship_not_found');
    return record;
  }

  async decideApplication(
    tx: Tx,
    input: ApplicationDecisionInput,
    at: Date,
  ): Promise<DecisionOutcome> {
    const issues = decisionIssues(input);
    if (issues.length > 0) throw new ValidationError(issues);
    const record = await this.application(tx, input.userId);
    if (record.version !== input.version) throw staleVersion(record);
    if (record.status !== 'pending') {
      throw new ConflictError('not_pending', 'The request was already decided');
    }
    return this.transition(
      tx,
      {
        record,
        applicationId: this.currentApplication(record),
        from: 'pending',
        to: input.decision,
        kind: input.decision,
        reason: input.reason,
        checklist: input.checklist,
        compensatesId: null,
        action: 'mentorship.decided',
        actor: input.actor,
      },
      at,
    );
  }

  async undoApplication(tx: Tx, input: ApplicationUndoInput, at: Date): Promise<DecisionOutcome> {
    const original = await this.decisions.find(tx, input.decisionId);
    if (original?.userId !== input.userId) {
      throw new NotFoundError('Decision not found', 'decision_not_found');
    }
    const record = await this.application(tx, input.userId);
    const undoUntil =
      original.decidedAt.getTime() + productRules.adminUndoMinutes * millisecondsPerMinute;
    if (original.decision === 'undo') throw undoNotApplicable();
    if (at.getTime() > undoUntil) {
      throw new ConflictError('undo_expired', 'The undo window is over');
    }
    if (record.version !== original.resultingVersion) throw undoNotApplicable();
    if (record.version !== input.version) throw staleVersion(record);
    return this.transition(
      tx,
      {
        record,
        applicationId: original.applicationId,
        from: original.decision,
        to: 'pending',
        kind: 'undo',
        reason: null,
        checklist: null,
        compensatesId: original.id,
        action: 'mentorship.decision_undone',
        actor: input.actor,
      },
      at,
    );
  }

  deliver(outcome: Pick<DecisionOutcome, 'push'>): Promise<void> {
    return this.notifier.deliver(outcome.push);
  }

  private currentApplication(record: MentorshipRecord): string {
    if (!record.currentApplicationId) {
      throw new NotFoundError('Mentorship request not found', 'mentorship_not_found');
    }
    return record.currentApplicationId;
  }

  private async transition(tx: Tx, change: Transition, at: Date): Promise<DecisionOutcome> {
    const { record, actor } = change;
    const before = { status: record.status, version: record.version };
    const mentorship = await this.mentorships.transition(tx, {
      userId: record.userId,
      expectedVersion: record.version,
      expectedStatus: change.from,
      status: change.to,
      decidedAt: change.to === 'pending' ? null : at,
    });
    if (!mentorship) throw staleVersion(await this.application(tx, record.userId));
    const decision: MentorshipDecisionRecord = {
      id: newId(),
      userId: record.userId,
      applicationId: change.applicationId,
      decision: change.kind,
      reason: change.reason,
      checklist: change.checklist,
      actorId: actor.id,
      resultingVersion: mentorship.version,
      compensatesId: change.compensatesId,
      decidedAt: at,
    };
    await this.decisions.insert(tx, decision);
    await this.audit.record(tx, {
      actorId: actor.id,
      actorRole: actor.role,
      action: change.action,
      targetType: 'mentorship',
      targetId: record.userId,
      reason: change.reason,
      before,
      after: { status: mentorship.status, version: mentorship.version },
      requestId: actor.requestId,
      at,
    });
    const notice = decisionNotice(change.kind);
    const push = await this.notifier.notify(tx, {
      userId: record.userId,
      kind: 'mentorship',
      preference: null,
      title: notice.title,
      body: notice.body,
      dedupeKey: decisionDedupeKey(decision.id),
      actorId: null,
      at,
    });
    return { mentorship, decision, push };
  }
}
