import { Inject, Injectable } from '@nestjs/common';
import { AuditTrail, IdempotencyLedger, idempotencyPayloadHash } from '../../audit';
import { AppError, ConflictError, NotFoundError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import {
  CATALOG_ADMIN_REPOSITORY,
  CATALOG_DRAFT_REPOSITORY,
  CATALOG_REVISION_REPOSITORY,
  CatalogPublisher,
  careerDraftDocumentSchema,
  type CatalogAdminRepository,
  type CatalogDraftRepository,
  type CatalogRevisionRepository,
} from '../../content';
import { DatabaseService } from '../../database/database.service';
import type { DecisionActor } from '../../mentorship';
import { CatalogViews } from '../catalog-views';
import { careerAdminItemView } from '../domain/catalog-views';
import {
  publishResultSchema,
  type PublishDraftBody,
  type PublishResult,
} from '../dtos/admin-catalog.dto';

export interface PublishDraftCommand {
  draftId: string;
  body: PublishDraftBody;
  idempotencyKey: string;
  actor: DecisionActor;
}

@Injectable()
export class PublishDraftUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(CATALOG_DRAFT_REPOSITORY) private readonly drafts: CatalogDraftRepository,
    @Inject(CATALOG_ADMIN_REPOSITORY) private readonly catalog: CatalogAdminRepository,
    @Inject(CATALOG_REVISION_REPOSITORY) private readonly revisions: CatalogRevisionRepository,
    @Inject(CatalogPublisher) private readonly publisher: Pick<CatalogPublisher, 'publish'>,
    @Inject(CatalogViews) private readonly views: Pick<CatalogViews, 'revisions'>,
    @Inject(AuditTrail) private readonly audit: Pick<AuditTrail, 'record'>,
    @Inject(IdempotencyLedger) private readonly ledger: Pick<IdempotencyLedger, 'run'>,
  ) {}

  execute(command: PublishDraftCommand): Promise<PublishResult> {
    const { draftId, body, actor } = command;
    return this.database.transaction((tx) =>
      this.ledger.run(
        tx,
        {
          memberId: actor.id,
          key: command.idempotencyKey,
          scope: `POST /admin/catalog/drafts/${draftId}/publish`,
          payloadHash: idempotencyPayloadHash(body),
        },
        async () => {
          await this.drafts.lock(tx, draftId);
          const draft = await this.drafts.find(tx, draftId);
          if (!draft) throw new NotFoundError('Draft not found', 'draft_not_found');
          if (draft.discardedAt !== null) {
            throw new ConflictError('draft_discarded', 'The draft was discarded');
          }
          if (draft.version !== body.version) {
            throw new AppError(409, 'stale_version', 'The draft changed since it was loaded', {
              currentVersion: draft.version,
              status: 'open',
            });
          }
          const at = this.clock.now();
          const { revision, previous } = await this.publisher.publish(tx, {
            draft,
            document: careerDraftDocumentSchema.parse(draft.content),
            actorId: actor.id,
            at,
          });
          await this.audit.record(tx, {
            actorId: actor.id,
            actorRole: actor.role,
            action: 'catalog.published',
            targetType: 'career',
            targetId: draft.careerId,
            reason: body.note ?? null,
            before: previous && { revisionId: previous.id, number: previous.number },
            after: { revisionId: revision.id, number: revision.number, draftId: draft.id },
            requestId: actor.requestId,
            at,
          });
          const career = await this.catalog.findCareer(tx, draft.careerId);
          const stored = await this.revisions.findRevision(tx, revision.id);
          if (!career || !stored) throw new Error('published revision not found');
          const [item] = await this.views.revisions(tx, [stored], new Map());
          if (!item) throw new Error('revision view missing');
          return { career: careerAdminItemView(career), revision: item };
        },
        publishResultSchema,
      ),
    );
  }
}
