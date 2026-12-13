import { Inject, Injectable } from '@nestjs/common';
import { AuditTrail, IdempotencyLedger, idempotencyPayloadHash } from '../../audit';
import { AccessCache, AccountAccess } from '../../auth';
import { ForbiddenError, UnprocessableError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { productRules } from '../../config/product-rules';
import { DatabaseService } from '../../database/database.service';
import type { Tx } from '../../database/tx';
import {
  ModerationCaseDecisions,
  ModerationCases,
  isTargetAvailable,
  staleCaseVersion,
  type CaseRecord,
  type CaseResolution,
} from '../../moderation';
import { hasCapability } from '../../staff';
import { CaseDetails } from '../case-details';
import { CaseEffects } from '../case-effects';
import { allowedCaseActions } from '../domain/case-actions';
import { caseDetailSchema, type CaseDecisionBody, type CaseDetail } from '../dtos/admin-case.dto';
import type { StaffActor } from '../staff-actor';

export type CaseActor = StaffActor;

export interface CaseDecisionCommand {
  caseId: string;
  body: CaseDecisionBody;
  idempotencyKey: string;
  actor: CaseActor;
}

interface Applied {
  action: string;
  resolution: CaseResolution;
  sanctionId: string | null;
}

@Injectable()
export class DecideCaseUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(IdempotencyLedger) private readonly ledger: Pick<IdempotencyLedger, 'run'>,
    @Inject(AuditTrail) private readonly audit: Pick<AuditTrail, 'record'>,
    @Inject(ModerationCases) private readonly cases: Pick<ModerationCases, 'require'>,
    @Inject(ModerationCaseDecisions)
    private readonly decisions: Pick<ModerationCaseDecisions, 'decide'>,
    @Inject(CaseEffects) private readonly effects: Pick<CaseEffects, 'removeTarget'>,
    @Inject(AccountAccess) private readonly access: Pick<AccountAccess, 'suspend'>,
    @Inject(CaseDetails) private readonly details: Pick<CaseDetails, 'load'>,
    @Inject(AccessCache) private readonly accessCache: Pick<AccessCache, 'invalidate'>,
  ) {}

  async execute(command: CaseDecisionCommand): Promise<CaseDetail> {
    const { caseId, body, actor } = command;
    const suspendedUsers: string[] = [];
    const detail = await this.database.transaction((tx) =>
      this.ledger.run(
        tx,
        {
          memberId: actor.id,
          key: command.idempotencyKey,
          scope: `POST /admin/cases/${caseId}/decision`,
          payloadHash: idempotencyPayloadHash(body),
        },
        async () => {
          const at = this.clock.now();
          const record = await this.cases.require(tx, caseId);
          this.assertAllowed(record, command);
          const applied = await this.apply(tx, record, command, at);
          if (applied.sanctionId !== null && record.authorId !== null) {
            suspendedUsers.push(record.authorId);
          }
          const outcome = await this.decisions.decide(
            tx,
            {
              caseId,
              version: body.version,
              action: applied.action,
              resolution: applied.resolution,
              reason: body.reason,
              actorId: actor.id,
              sanctionId: applied.sanctionId,
            },
            at,
          );
          await this.audit.record(tx, {
            actorId: actor.id,
            actorRole: actor.role,
            action: 'case.decided',
            targetType: 'case',
            targetId: caseId,
            reason: body.reason,
            before: { status: record.status, version: record.version },
            after: {
              status: outcome.record.status,
              resolution: applied.resolution,
              version: outcome.record.version,
              sanctionId: applied.sanctionId,
            },
            requestId: actor.requestId,
            at,
          });
          return this.details.load(tx, caseId, at);
        },
        caseDetailSchema,
      ),
    );
    for (const userId of suspendedUsers) this.accessCache.invalidate(userId);
    return detail;
  }

  private assertAllowed(record: CaseRecord, command: CaseDecisionCommand): void {
    const { body, actor } = command;
    if (record.status === 'resolved') return;
    if (record.version !== body.version) throw staleCaseVersion(record);
    if (!allowedCaseActions(record, isTargetAvailable(record)).includes(body.action)) {
      throw new UnprocessableError('action_not_allowed', 'The action does not apply to this case');
    }
    if (body.action === 'suspend' && !hasCapability(actor.role, 'case.suspend')) {
      throw new ForbiddenError('forbidden', 'Missing capability');
    }
  }

  private async apply(
    tx: Tx,
    record: CaseRecord,
    command: CaseDecisionCommand,
    at: Date,
  ): Promise<Applied> {
    const { body, actor } = command;
    if (body.action === 'ignore') {
      return { action: 'ignore', resolution: 'ignored', sanctionId: null };
    }
    if (body.action === 'remove') {
      await this.effects.removeTarget(tx, record, at);
      return { action: 'remove', resolution: 'removed', sanctionId: null };
    }
    const { sanction } = await this.access.suspend(
      tx,
      {
        userId: record.authorId ?? '',
        reason: body.reason,
        caseId: record.id,
        actorId: actor.id,
        expectedVersion: null,
        days: productRules.caseSuspensionDays,
      },
      at,
    );
    if (body.removeContent) await this.effects.removeTarget(tx, record, at);
    return {
      action: body.removeContent ? 'suspend_remove' : 'suspend',
      resolution: 'suspended',
      sanctionId: sanction.id,
    };
  }
}
