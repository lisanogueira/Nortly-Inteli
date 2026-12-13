import { Inject, Injectable } from '@nestjs/common';
import { AuditTrail } from '../../audit';
import { AppError, ConflictError, NotFoundError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import {
  CATALOG_DRAFT_REPOSITORY,
  type CareerDraftDocument,
  type CatalogDraftRepository,
} from '../../content';
import { DatabaseService } from '../../database/database.service';
import type { DecisionActor } from '../../mentorship';
import { CatalogViews } from '../catalog-views';
import type { CatalogDraftView } from '../dtos/admin-catalog.dto';

export interface SaveDraftCommand {
  draftId: string;
  content: CareerDraftDocument;
  version: number;
  actor: DecisionActor;
}

@Injectable()
export class SaveDraftUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(CATALOG_DRAFT_REPOSITORY) private readonly drafts: CatalogDraftRepository,
    @Inject(CatalogViews) private readonly views: Pick<CatalogViews, 'draft'>,
    @Inject(AuditTrail) private readonly audit: Pick<AuditTrail, 'record'>,
  ) {}

  execute(command: SaveDraftCommand): Promise<CatalogDraftView> {
    const { draftId, actor } = command;
    return this.database.transaction(async (tx) => {
      await this.drafts.lock(tx, draftId);
      const current = await this.drafts.find(tx, draftId);
      if (!current) throw new NotFoundError('Draft not found', 'draft_not_found');
      if (current.discardedAt !== null) {
        throw new ConflictError('draft_discarded', 'The draft was discarded');
      }
      if (current.version !== command.version) {
        throw new AppError(409, 'stale_version', 'The draft changed since it was loaded', {
          currentVersion: current.version,
          status: 'open',
        });
      }
      const at = this.clock.now();
      const saved = await this.drafts.save(tx, {
        id: draftId,
        expectedVersion: command.version,
        content: command.content,
        updatedBy: actor.id,
        at,
      });
      if (!saved) throw new ConflictError('draft_discarded', 'The draft was discarded');
      await this.audit.record(tx, {
        actorId: actor.id,
        actorRole: actor.role,
        action: 'catalog.draft_saved',
        targetType: 'catalog_draft',
        targetId: draftId,
        reason: null,
        before: { version: current.version },
        after: { version: saved.version },
        requestId: actor.requestId,
        at,
      });
      return this.views.draft(tx, saved);
    });
  }
}
