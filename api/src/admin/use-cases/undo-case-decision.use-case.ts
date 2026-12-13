import { Inject, Injectable } from '@nestjs/common';
import { AuditTrail, IdempotencyLedger, idempotencyPayloadHash } from '../../audit';
import { AccessCache, AccountAccess } from '../../auth';
import { CLOCK, type Clock } from '../../common/clock';
import { DatabaseService } from '../../database/database.service';
import { ModerationCaseDecisions } from '../../moderation';
import { CaseDetails } from '../case-details';
import { CaseEffects } from '../case-effects';
import { caseDetailSchema, type CaseDetail, type CaseUndoBody } from '../dtos/admin-case.dto';
import type { CaseActor } from './decide-case.use-case';

export interface CaseUndoCommand {
  caseId: string;
  body: CaseUndoBody;
  idempotencyKey: string;
  actor: CaseActor;
}

const removalActions: ReadonlySet<string> = new Set(['remove', 'suspend_remove']);

@Injectable()
export class UndoCaseDecisionUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(IdempotencyLedger) private readonly ledger: Pick<IdempotencyLedger, 'run'>,
    @Inject(AuditTrail) private readonly audit: Pick<AuditTrail, 'record'>,
    @Inject(ModerationCaseDecisions)
    private readonly decisions: Pick<ModerationCaseDecisions, 'undo'>,
    @Inject(CaseEffects) private readonly effects: Pick<CaseEffects, 'restoreTarget'>,
    @Inject(AccountAccess) private readonly access: Pick<AccountAccess, 'liftSanction'>,
    @Inject(CaseDetails) private readonly details: Pick<CaseDetails, 'load'>,
    @Inject(AccessCache) private readonly accessCache: Pick<AccessCache, 'invalidate'>,
  ) {}

  async execute(command: CaseUndoCommand): Promise<CaseDetail> {
    const { caseId, body, actor } = command;
    const liftedUsers: string[] = [];
    const detail = await this.database.transaction((tx) =>
      this.ledger.run(
        tx,
        {
          memberId: actor.id,
          key: command.idempotencyKey,
          scope: `POST /admin/cases/${caseId}/decision/undo`,
          payloadHash: idempotencyPayloadHash(body),
        },
        async () => {
          const at = this.clock.now();
          const outcome = await this.decisions.undo(
            tx,
            { caseId, decisionId: body.decisionId, version: body.version, actorId: actor.id },
            at,
          );
          const { record, original } = outcome;
          const restored = removalActions.has(original.action)
            ? await this.effects.restoreTarget(tx, record)
            : false;
          const lifted =
            original.sanctionId === null
              ? false
              : await this.access.liftSanction(tx, original.sanctionId, actor.id, at);
          if (lifted && record.authorId !== null) liftedUsers.push(record.authorId);
          await this.audit.record(tx, {
            actorId: actor.id,
            actorRole: actor.role,
            action: 'case.decision_undone',
            targetType: 'case',
            targetId: caseId,
            before: { status: 'resolved', version: body.version },
            after: {
              status: record.status,
              version: record.version,
              contentRestored: restored,
              sanctionLifted: lifted,
            },
            requestId: actor.requestId,
            at,
          });
          return this.details.load(tx, caseId, at);
        },
        caseDetailSchema,
      ),
    );
    for (const userId of liftedUsers) this.accessCache.invalidate(userId);
    return detail;
  }
}
