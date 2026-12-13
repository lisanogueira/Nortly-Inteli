import { Inject, Injectable } from '@nestjs/common';
import { AuditTrail, IdempotencyLedger, idempotencyPayloadHash } from '../../audit';
import { CLOCK, type Clock } from '../../common/clock';
import { CatalogDrafts } from '../../content';
import { DatabaseService } from '../../database/database.service';
import type { DecisionActor } from '../../mentorship';
import { CatalogViews } from '../catalog-views';
import {
  catalogDraftViewSchema,
  type CatalogDraftView,
  type CreateDraftBody,
} from '../dtos/admin-catalog.dto';

export interface CreateDraftCommand {
  careerId: string;
  body: CreateDraftBody;
  idempotencyKey: string;
  actor: DecisionActor;
}

@Injectable()
export class CreateDraftUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(CatalogDrafts) private readonly drafts: Pick<CatalogDrafts, 'createDraft'>,
    @Inject(CatalogViews) private readonly views: Pick<CatalogViews, 'draft'>,
    @Inject(AuditTrail) private readonly audit: Pick<AuditTrail, 'record'>,
    @Inject(IdempotencyLedger) private readonly ledger: Pick<IdempotencyLedger, 'run'>,
  ) {}

  execute(command: CreateDraftCommand): Promise<CatalogDraftView> {
    const { careerId, body, actor } = command;
    return this.database.transaction((tx) =>
      this.ledger.run(
        tx,
        {
          memberId: actor.id,
          key: command.idempotencyKey,
          scope: `POST /admin/catalog/careers/${careerId}/drafts`,
          payloadHash: idempotencyPayloadHash(body),
        },
        async () => {
          const at = this.clock.now();
          const draft = await this.drafts.createDraft(tx, {
            careerId,
            fromRevisionId: body.fromRevisionId ?? null,
            actorId: actor.id,
            at,
          });
          await this.audit.record(tx, {
            actorId: actor.id,
            actorRole: actor.role,
            action: 'catalog.draft_created',
            targetType: 'catalog_draft',
            targetId: draft.id,
            reason: null,
            before: null,
            after: { careerId, basedOnRevisionId: draft.basedOnRevisionId },
            requestId: actor.requestId,
            at,
          });
          return this.views.draft(tx, draft);
        },
        catalogDraftViewSchema,
      ),
    );
  }
}
