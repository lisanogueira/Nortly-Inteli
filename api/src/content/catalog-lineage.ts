import { Inject, Injectable } from '@nestjs/common';
import type { Tx } from '../database/tx';
import type { CareerDraftDocument, DraftIssue } from './domain/career-document';
import { noOrigins, originIssues, type OriginLineage } from './domain/origin-lineage';
import type { CatalogDraftRecord } from './interfaces/catalog-draft.repository';
import {
  CATALOG_REVISION_REPOSITORY,
  type CatalogRevisionRepository,
} from './interfaces/catalog-revision.repository';
import {
  CATALOG_WRITER_REPOSITORY,
  type CatalogWriterRepository,
} from './interfaces/catalog-writer.repository';

@Injectable()
export class CatalogLineage {
  constructor(
    @Inject(CATALOG_WRITER_REPOSITORY)
    private readonly writer: Pick<
      CatalogWriterRepository,
      'lastRevisionNumber' | 'currentRevision'
    >,
    @Inject(CATALOG_REVISION_REPOSITORY)
    private readonly revisions: Pick<CatalogRevisionRepository, 'lineageOf'>,
  ) {}

  async originsFor(
    tx: Tx,
    careerId: string,
    basedOnRevisionId: string | null,
  ): Promise<OriginLineage | null> {
    if ((await this.writer.lastRevisionNumber(tx, careerId)) === 0) return null;
    const baseId = basedOnRevisionId ?? (await this.writer.currentRevision(tx, careerId))?.id;
    if (!baseId) return noOrigins;
    return this.revisions.lineageOf(tx, baseId);
  }

  async issues(
    tx: Tx,
    draft: Pick<CatalogDraftRecord, 'careerId' | 'basedOnRevisionId'>,
    document: CareerDraftDocument,
  ): Promise<DraftIssue[]> {
    const origins = await this.originsFor(tx, draft.careerId, draft.basedOnRevisionId);
    return originIssues(document, origins);
  }
}
