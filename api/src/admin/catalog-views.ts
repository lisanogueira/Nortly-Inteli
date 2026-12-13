import { Inject, Injectable } from '@nestjs/common';
import {
  CatalogLineage,
  careerDraftDocumentSchema,
  publishIssues,
  type CatalogDraftRecord,
  type RevisionOutline,
} from '../content';
import type { Tx } from '../database/tx';
import { STAFF_MEMBER_REPOSITORY, type StaffMemberRepository } from '../staff';
import {
  catalogDraftViewModel,
  revisionItemView,
  type CatalogDraftViewModel,
  type NameLookup,
  type RevisionItemView,
} from './domain/catalog-views';

@Injectable()
export class CatalogViews {
  constructor(
    @Inject(STAFF_MEMBER_REPOSITORY)
    private readonly members: Pick<StaffMemberRepository, 'findByIds'>,
    private readonly lineage: CatalogLineage,
  ) {}

  async names(tx: Tx, ids: readonly (string | null)[]): Promise<NameLookup> {
    const unique = [...new Set(ids.filter((id): id is string => id !== null))];
    const members = await this.members.findByIds(tx, unique);
    return new Map(members.map((member) => [member.id, member.name]));
  }

  async drafts(tx: Tx, records: readonly CatalogDraftRecord[]): Promise<CatalogDraftViewModel[]> {
    const names = await this.names(
      tx,
      records.map((record) => record.updatedBy),
    );
    const views: CatalogDraftViewModel[] = [];
    for (const record of records) {
      const document = careerDraftDocumentSchema.parse(record.content);
      const issues = [
        ...publishIssues(document),
        ...(await this.lineage.issues(tx, record, document)),
      ];
      views.push(catalogDraftViewModel(record, document, issues, names));
    }
    return views;
  }

  async draft(tx: Tx, record: CatalogDraftRecord): Promise<CatalogDraftViewModel> {
    const [view] = await this.drafts(tx, [record]);
    if (!view) throw new Error('draft view missing');
    return view;
  }

  async revisions(
    tx: Tx,
    revisions: readonly RevisionOutline[],
    counts: ReadonlyMap<string, number>,
  ): Promise<RevisionItemView[]> {
    const names = await this.names(
      tx,
      revisions.map((revision) => revision.publishedBy),
    );
    return revisions.map((revision) =>
      revisionItemView(revision, counts.get(revision.id) ?? 0, names),
    );
  }
}
