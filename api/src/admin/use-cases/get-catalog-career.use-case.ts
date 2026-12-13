import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError } from '../../common/app-error';
import {
  CATALOG_ADMIN_REPOSITORY,
  CATALOG_DRAFT_REPOSITORY,
  CATALOG_REVISION_REPOSITORY,
  type CatalogAdminRepository,
  type CatalogDraftRepository,
  type CatalogRevisionRepository,
} from '../../content';
import { DatabaseService } from '../../database/database.service';
import { CatalogViews } from '../catalog-views';
import { careerAdminItemView } from '../domain/catalog-views';
import type { CareerDetail } from '../dtos/admin-catalog.dto';

@Injectable()
export class GetCatalogCareerUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CATALOG_ADMIN_REPOSITORY) private readonly catalog: CatalogAdminRepository,
    @Inject(CATALOG_REVISION_REPOSITORY) private readonly revisions: CatalogRevisionRepository,
    @Inject(CATALOG_DRAFT_REPOSITORY) private readonly drafts: CatalogDraftRepository,
    @Inject(CatalogViews) private readonly views: CatalogViews,
  ) {}

  execute(careerId: string): Promise<CareerDetail> {
    return this.database.transaction(async (tx) => {
      const career = await this.catalog.findCareer(tx, careerId);
      if (!career) throw new NotFoundError('Career not found', 'career_not_found');
      const revisions = await this.revisions.listRevisions(tx, careerId);
      const counts = await this.catalog.enrollmentsByRevision(tx, careerId);
      const drafts = await this.drafts.listOpen(tx, careerId);
      return {
        ...careerAdminItemView(career),
        revisions: await this.views.revisions(tx, revisions, counts),
        drafts: await this.views.drafts(tx, drafts),
      };
    });
  }
}
