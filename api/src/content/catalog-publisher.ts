import { Inject, Injectable } from '@nestjs/common';
import { AppError, NotFoundError } from '../common/app-error';
import { newId } from '../common/ids';
import type { Tx } from '../database/tx';
import { CatalogLineage } from './catalog-lineage';
import type { CareerDraftDocument, DraftIssue } from './domain/career-document';
import { materializeDocument } from './domain/materialize';
import { noOrigins, originIssues } from './domain/origin-lineage';
import { publishIssues } from './domain/publishable';
import {
  CATALOG_DRAFT_REPOSITORY,
  type CatalogDraftRecord,
  type CatalogDraftRepository,
} from './interfaces/catalog-draft.repository';
import {
  CATALOG_WRITER_REPOSITORY,
  type CatalogWriterRepository,
  type NewRevisionRow,
  type PreviousRevision,
} from './interfaces/catalog-writer.repository';

export interface PublishInput {
  draft: CatalogDraftRecord;
  document: CareerDraftDocument;
  actorId: string;
  at: Date;
}

export interface PublishOutcome {
  revision: NewRevisionRow;
  previous: PreviousRevision | null;
}

function mentorReferences(
  document: CareerDraftDocument,
): { id: string; path: (string | number)[] }[] {
  const references: { id: string; path: (string | number)[] }[] = [];
  for (const [stageIndex, stage] of document.stages.entries()) {
    for (const [taskIndex, task] of stage.tasks.entries()) {
      if (task.mentorId !== null) {
        references.push({
          id: task.mentorId,
          path: ['stages', stageIndex, 'tasks', taskIndex, 'mentorId'],
        });
      }
    }
    if (stage.recommendation) {
      references.push({
        id: stage.recommendation.mentorId,
        path: ['stages', stageIndex, 'recommendation', 'mentorId'],
      });
    }
  }
  return references;
}

@Injectable()
export class CatalogPublisher {
  constructor(
    @Inject(CATALOG_WRITER_REPOSITORY) private readonly writer: CatalogWriterRepository,
    @Inject(CATALOG_DRAFT_REPOSITORY) private readonly drafts: CatalogDraftRepository,
    private readonly lineage: CatalogLineage,
  ) {}

  async publish(tx: Tx, input: PublishInput): Promise<PublishOutcome> {
    const { draft, document, actorId, at } = input;
    await this.writer.lockCareer(tx, draft.careerId);
    const origins = await this.lineage.originsFor(tx, draft.careerId, draft.basedOnRevisionId);
    const issues = [
      ...publishIssues(document),
      ...originIssues(document, origins),
      ...(await this.missingMentors(tx, document)),
    ];
    if (issues.length > 0) {
      throw new AppError(422, 'draft_not_publishable', 'The draft has pending issues', { issues });
    }
    const previous = await this.writer.currentRevision(tx, draft.careerId);
    const number = (await this.writer.lastRevisionNumber(tx, draft.careerId)) + 1;
    const revision: NewRevisionRow = {
      id: newId(),
      careerId: draft.careerId,
      number,
      summary: document.summary,
      dayToDay: document.dayToDay,
      totalStages: document.stages.length,
      basedOnRevisionId: draft.basedOnRevisionId ?? previous?.id ?? null,
      sourceMentorTrailId: draft.sourceMentorTrailId,
      publishedBy: actorId,
      publishedAt: at,
    };
    await this.writer.insertRevision(tx, revision);
    await this.writer.insertContent(
      tx,
      materializeDocument(document, draft.careerId, revision.id, newId, origins ?? noOrigins),
    );
    if (previous) {
      await this.writer.carryRecommendationState(tx, previous.id, revision.id);
    }
    await this.writer.makeCurrent(tx, revision, previous);
    const closed = await this.drafts.close(tx, {
      id: draft.id,
      expectedVersion: draft.version,
      by: actorId,
      at,
    });
    if (!closed) throw new NotFoundError('Draft not found', 'draft_not_found');
    return { revision, previous };
  }

  private async missingMentors(tx: Tx, document: CareerDraftDocument): Promise<DraftIssue[]> {
    const references = mentorReferences(document);
    if (references.length === 0) return [];
    const known = await this.writer.existingUserIds(tx, [
      ...new Set(references.map((reference) => reference.id)),
    ]);
    return references
      .filter((reference) => !known.has(reference.id))
      .map((reference) => ({
        path: reference.path,
        code: 'mentor_not_found',
        message: 'The mentor does not exist',
      }));
  }
}
