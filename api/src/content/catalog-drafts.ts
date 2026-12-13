import { Inject, Injectable } from '@nestjs/common';
import { ConflictError, NotFoundError, UnprocessableError } from '../common/app-error';
import { newId } from '../common/ids';
import type { Tx } from '../database/tx';
import type { CareerDraftDocument } from './domain/career-document';
import { careerSlug } from './domain/career-slug';
import { revisionToDraft } from './domain/revision-to-draft';
import { applyStepNames } from './domain/step-names';
import {
  CATALOG_ADMIN_REPOSITORY,
  type CatalogAdminRepository,
} from './interfaces/catalog-admin.repository';
import {
  CATALOG_DRAFT_REPOSITORY,
  type CatalogDraftRecord,
  type CatalogDraftRepository,
} from './interfaces/catalog-draft.repository';
import {
  CATALOG_REVISION_REPOSITORY,
  type CatalogRevisionRepository,
} from './interfaces/catalog-revision.repository';
import { CONTENT_REPOSITORY, type ContentRepository } from './interfaces/content.repository';

export interface DraftBase {
  document: CareerDraftDocument;
  basedOnRevisionId: string | null;
}

const emptyDocument = (): CareerDraftDocument => ({ summary: '', dayToDay: [], stages: [] });

@Injectable()
export class CatalogDrafts {
  constructor(
    @Inject(CONTENT_REPOSITORY) private readonly content: ContentRepository,
    @Inject(CATALOG_REVISION_REPOSITORY) private readonly revisions: CatalogRevisionRepository,
    @Inject(CATALOG_ADMIN_REPOSITORY) private readonly catalog: CatalogAdminRepository,
    @Inject(CATALOG_DRAFT_REPOSITORY) private readonly drafts: CatalogDraftRepository,
  ) {}

  async createCareer(
    tx: Tx,
    input: { name: string; actorId: string; at: Date },
  ): Promise<{ careerId: string; draft: CatalogDraftRecord }> {
    const careerId = careerSlug(input.name);
    if (careerId === '') {
      throw new UnprocessableError('invalid_career_name', 'The name has no usable characters');
    }
    const position = await this.catalog.nextPosition(tx);
    if (await this.catalog.findCareer(tx, careerId)) {
      throw new ConflictError('career_exists', 'A career with this name already exists');
    }
    await this.catalog.create(tx, { id: careerId, name: input.name, position });
    const draft = await this.drafts.insert(tx, {
      id: newId(),
      careerId,
      basedOnRevisionId: null,
      sourceMentorTrailId: null,
      content: emptyDocument(),
      createdBy: input.actorId,
      at: input.at,
    });
    return { careerId, draft };
  }

  async baseFor(tx: Tx, careerId: string, fromRevisionId: string | null): Promise<DraftBase> {
    const career = await this.content.findCareer(tx, careerId);
    if (!career) throw new NotFoundError('Career not found', 'career_not_found');
    const revisionId = fromRevisionId ?? career.revisionId;
    if (revisionId === null) return { document: emptyDocument(), basedOnRevisionId: null };
    const source = await this.revisions.findRevisionContent(tx, revisionId);
    if (source?.careerId !== careerId) {
      throw new NotFoundError('Revision not found', 'revision_not_found');
    }
    return { document: revisionToDraft(source), basedOnRevisionId: revisionId };
  }

  async createDraft(
    tx: Tx,
    input: { careerId: string; fromRevisionId: string | null; actorId: string; at: Date },
  ): Promise<CatalogDraftRecord> {
    const base = await this.baseFor(tx, input.careerId, input.fromRevisionId);
    return this.drafts.insert(tx, {
      id: newId(),
      careerId: input.careerId,
      basedOnRevisionId: base.basedOnRevisionId,
      sourceMentorTrailId: null,
      content: base.document,
      createdBy: input.actorId,
      at: input.at,
    });
  }

  async createFromTrail(
    tx: Tx,
    input: {
      careerId: string;
      trailId: string;
      steps: readonly string[];
      actorId: string;
      at: Date;
    },
  ): Promise<CatalogDraftRecord> {
    const base = await this.baseFor(tx, input.careerId, null);
    return this.drafts.insert(tx, {
      id: newId(),
      careerId: input.careerId,
      basedOnRevisionId: base.basedOnRevisionId,
      sourceMentorTrailId: input.trailId,
      content: applyStepNames(base.document, input.steps),
      createdBy: input.actorId,
      at: input.at,
    });
  }

  findByTrail(tx: Tx, trailId: string): Promise<CatalogDraftRecord | null> {
    return this.drafts.findBySourceTrail(tx, trailId);
  }

  lockTrail(tx: Tx, trailId: string): Promise<void> {
    return this.drafts.lock(tx, `trail:${trailId}`);
  }
}
