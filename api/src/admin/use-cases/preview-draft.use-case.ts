import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError } from '../../common/app-error';
import {
  CATALOG_DRAFT_REPOSITORY,
  careerDraftDocumentSchema,
  draftPreview,
  type CareerPreview,
  type CatalogDraftRepository,
} from '../../content';
import { DatabaseService } from '../../database/database.service';

@Injectable()
export class PreviewDraftUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CATALOG_DRAFT_REPOSITORY) private readonly drafts: CatalogDraftRepository,
  ) {}

  execute(draftId: string): Promise<CareerPreview> {
    return this.database.transaction(async (tx) => {
      const draft = await this.drafts.find(tx, draftId);
      if (draft?.discardedAt !== null) {
        throw new NotFoundError('Draft not found', 'draft_not_found');
      }
      return draftPreview(careerDraftDocumentSchema.parse(draft.content));
    });
  }
}
