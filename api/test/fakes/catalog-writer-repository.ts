import type {
  CatalogWriterRepository,
  NewRevisionRow,
  PreviousRevision,
  WriterContent,
} from '../../src/content/interfaces/catalog-writer.repository';

export class FakeCatalogWriterRepository implements CatalogWriterRepository {
  readonly revisions: NewRevisionRow[] = [];
  readonly contents: WriterContent[] = [];
  readonly calls: string[] = [];
  readonly carried: { fromRevisionId: string; toRevisionId: string }[] = [];
  users = new Set<string>();
  current = new Map<string, PreviousRevision>();
  failOnInsertContent = false;

  constructor(private readonly onRevision: (row: NewRevisionRow) => void = () => undefined) {}

  lockCareer(): Promise<void> {
    this.calls.push('lockCareer');
    return Promise.resolve();
  }

  currentRevision(_tx: unknown, careerId: string): Promise<PreviousRevision | null> {
    return Promise.resolve(this.current.get(careerId) ?? null);
  }

  lastRevisionNumber(_tx: unknown, careerId: string): Promise<number> {
    const numbers = this.revisions
      .filter((revision) => revision.careerId === careerId)
      .map((revision) => revision.number);
    return Promise.resolve(Math.max(this.current.get(careerId)?.number ?? 0, ...numbers));
  }

  existingUserIds(_tx: unknown, ids: readonly string[]): Promise<Set<string>> {
    return Promise.resolve(new Set(ids.filter((id) => this.users.has(id))));
  }

  insertRevision(_tx: unknown, revision: NewRevisionRow): Promise<void> {
    this.calls.push('insertRevision');
    this.revisions.push(revision);
    this.onRevision(revision);
    return Promise.resolve();
  }

  insertContent(_tx: unknown, content: WriterContent): Promise<void> {
    this.calls.push('insertContent');
    if (this.failOnInsertContent) return Promise.reject(new Error('forced failure'));
    this.contents.push(content);
    return Promise.resolve();
  }

  carryRecommendationState(
    _tx: unknown,
    fromRevisionId: string,
    toRevisionId: string,
  ): Promise<void> {
    this.calls.push('carryRecommendationState');
    this.carried.push({ fromRevisionId, toRevisionId });
    return Promise.resolve();
  }

  makeCurrent(_tx: unknown, revision: NewRevisionRow): Promise<void> {
    this.calls.push('makeCurrent');
    this.current.set(revision.careerId, { id: revision.id, number: revision.number });
    return Promise.resolve();
  }
}
