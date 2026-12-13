import { Inject, Injectable } from '@nestjs/common';
import { AuditTrail } from '../audit';
import { AppError, ConflictError, NotFoundError, ValidationError } from '../common/app-error';
import { newId } from '../common/ids';
import { productRules } from '../config/product-rules';
import type { Tx } from '../database/tx';
import { Notifier, type PushMessage } from '../notifications';
import { trailDecisionDedupeKey, trailDecisionNotice } from './domain/trail-decision-notices';
import { trailDecisionIssues, type TrailDecisionAction } from './domain/trail-decision-rules';
import {
  MENTOR_TRAIL_DECISION_REPOSITORY,
  type MentorTrailDecisionKind,
  type MentorTrailDecisionRecord,
  type MentorTrailDecisionRepository,
} from './interfaces/mentor-trail-decision.repository';
import {
  MENTOR_TRAIL_REPOSITORY,
  type MentorTrailRecord,
  type MentorTrailRepository,
  type MentorTrailStatus,
} from './interfaces/mentor-trail.repository';
import type { DecisionActor } from './mentorship-decisions';

export interface TrailDecisionInput {
  trailId: string;
  decision: TrailDecisionAction;
  message: string | null;
  version: number;
  actor: DecisionActor;
}

export interface TrailUndoInput {
  trailId: string;
  decisionId: string;
  version: number;
  actor: DecisionActor;
}

export interface TrailDecisionOutcome {
  trail: MentorTrailRecord;
  decision: MentorTrailDecisionRecord;
  push: PushMessage | null;
}

interface Transition {
  record: MentorTrailRecord;
  from: MentorTrailStatus;
  to: MentorTrailStatus;
  kind: MentorTrailDecisionKind;
  message: string | null;
  compensatesId: string | null;
  action: string;
  actor: DecisionActor;
}

const millisecondsPerMinute = 60_000;

function staleVersion(record: MentorTrailRecord): AppError {
  return new AppError(409, 'stale_version', 'The trail changed since it was loaded', {
    currentVersion: record.version,
    status: record.status,
  });
}

function undoNotApplicable(): ConflictError {
  return new ConflictError('undo_not_applicable', 'The decision can no longer be undone');
}

@Injectable()
export class MentorTrailDecisions {
  constructor(
    @Inject(MENTOR_TRAIL_REPOSITORY) private readonly trails: MentorTrailRepository,
    @Inject(MENTOR_TRAIL_DECISION_REPOSITORY)
    private readonly decisions: MentorTrailDecisionRepository,
    @Inject(AuditTrail) private readonly audit: Pick<AuditTrail, 'record'>,
    @Inject(Notifier) private readonly notifier: Pick<Notifier, 'notify' | 'deliver'>,
  ) {}

  async trail(tx: Tx, trailId: string): Promise<MentorTrailRecord> {
    const record = await this.trails.find(tx, trailId);
    if (!record) throw new NotFoundError('Mentor trail not found', 'trail_not_found');
    return record;
  }

  async decideTrail(tx: Tx, input: TrailDecisionInput, at: Date): Promise<TrailDecisionOutcome> {
    const issues = trailDecisionIssues(input);
    if (issues.length > 0) throw new ValidationError(issues);
    const record = await this.trail(tx, input.trailId);
    if (record.version !== input.version) throw staleVersion(record);
    if (record.status !== 'review') {
      throw new ConflictError('not_in_review', 'The trail was already decided');
    }
    return this.transition(
      tx,
      {
        record,
        from: 'review',
        to: input.decision,
        kind: input.decision,
        message: input.message,
        compensatesId: null,
        action: 'mentor_trail.decided',
        actor: input.actor,
      },
      at,
    );
  }

  async undoTrail(tx: Tx, input: TrailUndoInput, at: Date): Promise<TrailDecisionOutcome> {
    const original = await this.decisions.find(tx, input.decisionId);
    if (original?.trailId !== input.trailId) {
      throw new NotFoundError('Decision not found', 'decision_not_found');
    }
    const record = await this.trail(tx, input.trailId);
    const undoUntil =
      original.decidedAt.getTime() + productRules.adminUndoMinutes * millisecondsPerMinute;
    if (original.decision === 'undo') throw undoNotApplicable();
    if (at.getTime() > undoUntil) {
      throw new ConflictError('undo_expired', 'The undo window is over');
    }
    if (record.version !== original.resultingVersion) throw undoNotApplicable();
    const latest = await this.trails.latestOf(tx, record.mentorId);
    if (latest?.id !== record.id) throw undoNotApplicable();
    if (record.version !== input.version) throw staleVersion(record);
    return this.transition(
      tx,
      {
        record,
        from: original.decision,
        to: 'review',
        kind: 'undo',
        message: null,
        compensatesId: original.id,
        action: 'mentor_trail.decision_undone',
        actor: input.actor,
      },
      at,
    );
  }

  deliver(outcome: Pick<TrailDecisionOutcome, 'push'>): Promise<void> {
    return this.notifier.deliver(outcome.push);
  }

  private async transition(tx: Tx, change: Transition, at: Date): Promise<TrailDecisionOutcome> {
    const { record, actor } = change;
    const before = { status: record.status, version: record.version };
    const trail = await this.trails.transition(tx, {
      id: record.id,
      expectedVersion: record.version,
      expectedStatus: change.from,
      status: change.to,
      decidedAt: change.to === 'review' ? null : at,
    });
    if (!trail) throw staleVersion(await this.trail(tx, record.id));
    const decision: MentorTrailDecisionRecord = {
      id: newId(),
      trailId: record.id,
      decision: change.kind,
      message: change.message,
      actorId: actor.id,
      resultingVersion: trail.version,
      compensatesId: change.compensatesId,
      decidedAt: at,
    };
    await this.decisions.insert(tx, decision);
    await this.audit.record(tx, {
      actorId: actor.id,
      actorRole: actor.role,
      action: change.action,
      targetType: 'mentor_trail',
      targetId: record.id,
      reason: change.message,
      before,
      after: { status: trail.status, version: trail.version },
      requestId: actor.requestId,
      at,
    });
    const notice = trailDecisionNotice(change.kind);
    const push = await this.notifier.notify(tx, {
      userId: record.mentorId,
      kind: 'mentorship',
      preference: null,
      title: notice.title,
      body: notice.body,
      dedupeKey: trailDecisionDedupeKey(decision.id),
      actorId: null,
      at,
    });
    return { trail, decision, push };
  }
}
