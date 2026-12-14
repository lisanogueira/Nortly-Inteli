import { Injectable } from '@nestjs/common';
import type { Tx } from '../../database/tx';
import type {
  CatalogRevisionRepository,
  OriginLineage,
  RevisionContent,
  RevisionOutline,
} from '../interfaces/catalog-revision.repository';

const byPosition = { orderBy: { position: 'asc' } } as const;

function toRevision(row: RevisionOutline): RevisionOutline {
  return {
    id: row.id,
    careerId: row.careerId,
    number: row.number,
    summary: row.summary,
    dayToDay: row.dayToDay,
    totalStages: row.totalStages,
    status: row.status,
    basedOnRevisionId: row.basedOnRevisionId,
    sourceMentorTrailId: row.sourceMentorTrailId,
    publishedBy: row.publishedBy,
    publishedAt: row.publishedAt,
  };
}

@Injectable()
export class PrismaCatalogRevisionRepository implements CatalogRevisionRepository {
  async findRevision(tx: Tx, revisionId: string): Promise<RevisionOutline | null> {
    const row = await tx.catalogRevision.findUnique({ where: { id: revisionId } });
    return row ? toRevision(row) : null;
  }

  async listRevisions(tx: Tx, careerId: string): Promise<RevisionOutline[]> {
    const rows = await tx.catalogRevision.findMany({
      where: { careerId },
      orderBy: { number: 'desc' },
    });
    return rows.map(toRevision);
  }

  async lineageOf(tx: Tx, revisionId: string): Promise<OriginLineage> {
    const stages = await tx.stage.findMany({
      where: { revisionId },
      select: { id: true, lineageId: true },
    });
    const tasks = await tx.task.findMany({
      where: { stage: { revisionId } },
      select: { id: true, lineageId: true },
    });
    return {
      stages: new Map(stages.map((stage) => [stage.id, stage.lineageId])),
      tasks: new Map(tasks.map((task) => [task.id, task.lineageId])),
    };
  }

  async findRevisionContent(tx: Tx, revisionId: string): Promise<RevisionContent | null> {
    const found = await tx.catalogRevision.findUnique({ where: { id: revisionId } });
    if (!found) return null;
    const stageRows = await tx.stage.findMany({
      where: { revisionId },
      orderBy: { index: 'asc' },
      include: {
        tasks: {
          ...byPosition,
          include: {
            questions: { ...byPosition, include: { options: { ...byPosition } } },
          },
        },
      },
    });
    const stageIds = stageRows.map((stage) => stage.id);
    const materials = await tx.material.findMany({
      where: { stageId: { in: stageIds } },
      ...byPosition,
    });
    const certifications = await tx.certification.findMany({
      where: { stageId: { in: stageIds } },
      ...byPosition,
    });
    const recommendations = await tx.stageRecommendation.findMany({
      where: { stageId: { in: stageIds } },
    });
    const revision = {
      ...found,
      stages: stageRows.map((stage) => ({
        ...stage,
        materials: materials.filter((material) => material.stageId === stage.id),
        certifications: certifications.filter((item) => item.stageId === stage.id),
        recommendation: recommendations.find((item) => item.stageId === stage.id) ?? null,
      })),
    };
    return {
      revisionId: revision.id,
      careerId: revision.careerId,
      summary: revision.summary,
      dayToDay: revision.dayToDay,
      stages: revision.stages.map((stage) => ({
        id: stage.id,
        title: stage.title,
        description: stage.description,
        tasks: stage.tasks.map((task) => ({
          id: task.id,
          title: task.title,
          topic: task.topic,
          headline: task.headline,
          xp: task.xp,
          minutes: task.minutes,
          readingMinutes: task.readingMinutes,
          reading: task.reading,
          mentorId: task.mentorId,
          questions: task.questions.map((question) => ({
            id: question.id,
            prompt: question.prompt,
            explanation: question.explanation,
            correctOptionId: question.correctOptionId,
            options: question.options.map((option) => ({ id: option.id, label: option.label })),
          })),
        })),
        materials: stage.materials.map((material) => ({
          title: material.title,
          kind: material.kind,
          durationMinutes: material.durationMinutes,
          source: material.source,
          price: material.price,
          affiliate: material.affiliate,
          url: material.url,
          partnerId: null,
        })),
        certifications: stage.certifications.map((certification) => ({
          name: certification.name,
          issuer: certification.issuer,
          price: certification.price,
          url: certification.url,
        })),
        recommendation: stage.recommendation && {
          mentorId: stage.recommendation.mentorId,
          materialTitle: stage.recommendation.materialTitle,
          quote: stage.recommendation.quote,
        },
      })),
    };
  }
}
