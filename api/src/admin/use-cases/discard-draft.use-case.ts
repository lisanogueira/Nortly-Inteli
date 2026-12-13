import { Inject, Injectable } from '@nestjs/common';
import { AuditTrail, IdempotencyLedger, idempotencyPayloadHash } from '../../audit';
import { AppError, ConflictError, NotFoundError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { CATALOG_DRAFT_REPOSITORY, type CatalogDraftRepository } from '../../content';
import { DatabaseService } from '../../database/database.service';
import type { DecisionActor } from '../../mentorship';
import { okSchema } from '../dtos/admin-catalog.dto';

export interface DiscardDraftCommand {
  draftId: string;
  version: number;
  idempotencyKey: string;
  actor: DecisionActor;
}

@Injectable()
export class DiscardDraftUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(CATALOG_DRAFT_REPOSITORY) private readonly drafts: CatalogDraftRepository,
    @Inject(AuditTrail) private readonly audit: Pick<AuditTrail, 'record'>,
    @Inject(IdempotencyLedger) private readonly ledger: Pick<IdempotencyLedger, 'run'>,
  ) {}

  execute(command: DiscardDraftCommand): Promise<{ ok: true }> {
    const { draftId, actor } = command;
    return this.database.transaction((tx) =>
      this.ledger.run(
        tx,
        {
          memberId: actor.id,
          key: command.idempotencyKey,
          scope: `DELETE /admin/catalog/drafts/${draftId}`,
          payloadHash: idempotencyPayloadHash({ version: command.version }),
        },
        async () => {
          await this.drafts.lock(tx, draftId);
          const current = await this.drafts.find(tx, draftId);
          if (!current) throw new NotFoundError('Draft not found', 'draft_not_found');
          if (current.discardedAt !== null) {
            throw new ConflictError('draft_discarded', 'The draft was already discarded');
          }
          if (current.version !== command.version) {
            throw new AppError(409, 'stale_version', 'The draft changed since it was loaded', {
              currentVersion: current.version,
              status: 'open',
            });
          }
          const at = this.clock.now();
          await this.drafts.close(tx, {
            id: draftId,
            expectedVersion: command.version,
            by: actor.id,
            at,
          });
          await this.audit.record(tx, {
            actorId: actor.id,
            actorRole: actor.role,
            action: 'catalog.draft_discarded',
            targetType: 'catalog_draft',
            targetId: draftId,
            reason: null,
            before: { careerId: current.careerId, version: current.version },
            after: null,
            requestId: actor.requestId,
            at,
          });
          return { ok: true as const };
        },
        okSchema,
      ),
    );
  }
}
