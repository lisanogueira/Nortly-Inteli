import type {
  CatalogDraftClose,
  CatalogDraftRecord,
  CatalogDraftRepository,
  CatalogDraftSave,
  NewCatalogDraft,
} from '../../src/content';

export class FakeCatalogDraftRepository implements CatalogDraftRepository {
  readonly drafts: CatalogDraftRecord[] = [];

  insert(_tx: unknown, draft: NewCatalogDraft): Promise<CatalogDraftRecord> {
    if (
      draft.sourceMentorTrailId !== null &&
      this.drafts.some((row) => row.sourceMentorTrailId === draft.sourceMentorTrailId)
    ) {
      return Promise.reject(new Error('source trail already converted'));
    }
    const record: CatalogDraftRecord = {
      id: draft.id,
      careerId: draft.careerId,
      basedOnRevisionId: draft.basedOnRevisionId,
      sourceMentorTrailId: draft.sourceMentorTrailId,
      content: draft.content,
      version: 1,
      createdBy: draft.createdBy,
      updatedBy: draft.createdBy,
      createdAt: draft.at,
      updatedAt: draft.at,
      discardedAt: null,
    };
    this.drafts.push(record);
    return Promise.resolve({ ...record });
  }

  find(_tx: unknown, id: string): Promise<CatalogDraftRecord | null> {
    const draft = this.drafts.find((row) => row.id === id);
    return Promise.resolve(draft ? { ...draft } : null);
  }

  lock(): Promise<void> {
    return Promise.resolve();
  }

  listOpen(_tx: unknown, careerId: string): Promise<CatalogDraftRecord[]> {
    return Promise.resolve(
      this.drafts
        .filter((row) => row.careerId === careerId && row.discardedAt === null)
        .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime() || (a.id < b.id ? -1 : 1))
        .map((row) => ({ ...row })),
    );
  }

  findBySourceTrail(_tx: unknown, trailId: string): Promise<CatalogDraftRecord | null> {
    const draft = this.drafts.find((row) => row.sourceMentorTrailId === trailId);
    return Promise.resolve(draft ? { ...draft } : null);
  }

  save(_tx: unknown, change: CatalogDraftSave): Promise<CatalogDraftRecord | null> {
    const draft = this.drafts.find((row) => row.id === change.id);
    if (draft?.version !== change.expectedVersion || draft.discardedAt !== null) {
      return Promise.resolve(null);
    }
    draft.content = change.content;
    draft.updatedBy = change.updatedBy;
    draft.updatedAt = change.at;
    draft.version += 1;
    return Promise.resolve({ ...draft });
  }

  close(_tx: unknown, change: CatalogDraftClose): Promise<CatalogDraftRecord | null> {
    const draft = this.drafts.find((row) => row.id === change.id);
    if (draft?.version !== change.expectedVersion || draft.discardedAt !== null) {
      return Promise.resolve(null);
    }
    draft.discardedAt = change.at;
    draft.updatedBy = change.by;
    draft.updatedAt = change.at;
    draft.version += 1;
    return Promise.resolve({ ...draft });
  }
}
