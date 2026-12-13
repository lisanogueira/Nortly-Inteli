import { Module } from '@nestjs/common';
import { CatalogDrafts } from './catalog-drafts';
import { CatalogLineage } from './catalog-lineage';
import { CatalogPublisher } from './catalog-publisher';
import { CATALOG_ADMIN_REPOSITORY } from './interfaces/catalog-admin.repository';
import { CATALOG_DRAFT_REPOSITORY } from './interfaces/catalog-draft.repository';
import { CATALOG_REVISION_REPOSITORY } from './interfaces/catalog-revision.repository';
import { CATALOG_WRITER_REPOSITORY } from './interfaces/catalog-writer.repository';
import { CONTENT_REPOSITORY } from './interfaces/content.repository';
import { PARTNER_REPOSITORY } from './interfaces/partner.repository';
import { Partners } from './partners';
import { PrismaCatalogAdminRepository } from './repositories/prisma-catalog-admin.repository';
import { PrismaCatalogDraftRepository } from './repositories/prisma-catalog-draft.repository';
import { PrismaCatalogRevisionRepository } from './repositories/prisma-catalog-revision.repository';
import { PrismaCatalogWriterRepository } from './repositories/prisma-catalog-writer.repository';
import { PrismaContentRepository } from './repositories/prisma-content.repository';
import { PrismaPartnerRepository } from './repositories/prisma-partner.repository';

@Module({
  providers: [
    { provide: CONTENT_REPOSITORY, useClass: PrismaContentRepository },
    { provide: CATALOG_REVISION_REPOSITORY, useClass: PrismaCatalogRevisionRepository },
    { provide: CATALOG_DRAFT_REPOSITORY, useClass: PrismaCatalogDraftRepository },
    { provide: CATALOG_ADMIN_REPOSITORY, useClass: PrismaCatalogAdminRepository },
    { provide: CATALOG_WRITER_REPOSITORY, useClass: PrismaCatalogWriterRepository },
    { provide: PARTNER_REPOSITORY, useClass: PrismaPartnerRepository },
    CatalogDrafts,
    CatalogLineage,
    CatalogPublisher,
    Partners,
  ],
  exports: [
    CONTENT_REPOSITORY,
    CATALOG_REVISION_REPOSITORY,
    CATALOG_DRAFT_REPOSITORY,
    CATALOG_ADMIN_REPOSITORY,
    CatalogDrafts,
    CatalogLineage,
    CatalogPublisher,
    Partners,
  ],
})
export class ContentModule {}
