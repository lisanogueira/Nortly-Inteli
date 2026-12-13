import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError } from '../../common/app-error';
import { CATALOG_DRAFT_REPOSITORY, type CatalogDraftRepository } from '../../content';
import { DatabaseService } from '../../database/database.service';
import { CatalogViews } from '../catalog-views';
import type { CatalogDraftView } from '../dtos/admin-catalog.dto';

@Injectable()
export class GetDraftUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CATALOG_DRAFT_REPOSITORY) private readonly drafts: CatalogDraftRepository,
    @Inject(CatalogViews) private readonly views: Pick<CatalogViews, 'draft'>,
  ) {}

  execute(draftId: string): Promise<CatalogDraftView> {
    return this.database.transaction(async (tx) => {
      const draft = await this.drafts.find(tx, draftId);
      if (draft?.discardedAt !== null) {
        throw new NotFoundError('Draft not found', 'draft_not_found');
      }
      return this.views.draft(tx, draft);
    });
  }
}
