import { Injectable } from '@nestjs/common';
import { toJsonObject } from '../../common/json';
import { lockFor } from '../../database/advisory-lock';
import type { Tx } from '../../database/tx';
import type {
  CatalogDraftClose,
  CatalogDraftRecord,
  CatalogDraftRepository,
  CatalogDraftSave,
  NewCatalogDraft,
} from '../interfaces/catalog-draft.repository';

@Injectable()
export class PrismaCatalogDraftRepository implements CatalogDraftRepository {
  insert(tx: Tx, draft: NewCatalogDraft): Promise<CatalogDraftRecord> {
    return tx.catalogDraft.create({
      data: {
        id: draft.id,
        careerId: draft.careerId,
        basedOnRevisionId: draft.basedOnRevisionId,
        sourceMentorTrailId: draft.sourceMentorTrailId,
        content: toJsonObject(draft.content),
        createdBy: draft.createdBy,
        updatedBy: draft.createdBy,
        createdAt: draft.at,
        updatedAt: draft.at,
      },
    });
  }

  find(tx: Tx, id: string): Promise<CatalogDraftRecord | null> {
    return tx.catalogDraft.findUnique({ where: { id } });
  }

  lock(tx: Tx, id: string): Promise<void> {
    return lockFor(tx, `catalog-draft:${id}`);
  }

  listOpen(tx: Tx, careerId: string): Promise<CatalogDraftRecord[]> {
    return tx.catalogDraft.findMany({
      where: { careerId, discardedAt: null },
      orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
    });
  }

  findBySourceTrail(tx: Tx, trailId: string): Promise<CatalogDraftRecord | null> {
    return tx.catalogDraft.findUnique({ where: { sourceMentorTrailId: trailId } });
  }

  async save(tx: Tx, change: CatalogDraftSave): Promise<CatalogDraftRecord | null> {
    const { count } = await tx.catalogDraft.updateMany({
      where: { id: change.id, version: change.expectedVersion, discardedAt: null },
      data: {
        content: toJsonObject(change.content),
        updatedBy: change.updatedBy,
        updatedAt: change.at,
        version: { increment: 1 },
      },
    });
    if (count === 0) return null;
    return tx.catalogDraft.findUniqueOrThrow({ where: { id: change.id } });
  }

  async close(tx: Tx, change: CatalogDraftClose): Promise<CatalogDraftRecord | null> {
    const { count } = await tx.catalogDraft.updateMany({
      where: { id: change.id, version: change.expectedVersion, discardedAt: null },
      data: {
        discardedAt: change.at,
        updatedBy: change.by,
        updatedAt: change.at,
        version: { increment: 1 },
      },
    });
    if (count === 0) return null;
    return tx.catalogDraft.findUniqueOrThrow({ where: { id: change.id } });
  }
}
