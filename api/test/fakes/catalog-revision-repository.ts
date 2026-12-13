import type {
  CatalogRevisionRepository,
  RevisionContent,
  RevisionOutline,
} from '../../src/content';
import type { OriginLineage } from '../../src/content/domain/origin-lineage';

export class FakeCatalogRevisionRepository implements CatalogRevisionRepository {
  readonly revisions: RevisionOutline[] = [];
  readonly contents = new Map<string, RevisionContent>();
  readonly lineages = new Map<string, OriginLineage>();
  onLineageOf: () => void = () => undefined;

  findRevision(_tx: unknown, revisionId: string): Promise<RevisionOutline | null> {
    return Promise.resolve(this.revisions.find((revision) => revision.id === revisionId) ?? null);
  }

  listRevisions(_tx: unknown, careerId: string): Promise<RevisionOutline[]> {
    return Promise.resolve(
      this.revisions
        .filter((revision) => revision.careerId === careerId)
        .sort((a, b) => b.number - a.number),
    );
  }

  findRevisionContent(_tx: unknown, revisionId: string): Promise<RevisionContent | null> {
    return Promise.resolve(this.contents.get(revisionId) ?? null);
  }

  lineageOf(_tx: unknown, revisionId: string): Promise<OriginLineage> {
    this.onLineageOf();
    const known = this.lineages.get(revisionId);
    if (known) return Promise.resolve(known);
    const content = this.contents.get(revisionId);
    const stages = content?.stages ?? [];
    return Promise.resolve({
      stages: new Map(stages.map((stage) => [stage.id, stage.id])),
      tasks: new Map(stages.flatMap((stage) => stage.tasks.map((task) => [task.id, task.id]))),
    });
  }
}
