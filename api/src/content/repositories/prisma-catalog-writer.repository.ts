import { Injectable } from '@nestjs/common';
import { lockFor } from '../../database/advisory-lock';
import type { Tx } from '../../database/tx';
import type {
  CatalogWriterRepository,
  NewRevisionRow,
  PreviousRevision,
  WriterContent,
} from '../interfaces/catalog-writer.repository';

@Injectable()
export class PrismaCatalogWriterRepository implements CatalogWriterRepository {
  lockCareer(tx: Tx, careerId: string): Promise<void> {
    return lockFor(tx, `catalog-publish:${careerId}`);
  }

  async currentRevision(tx: Tx, careerId: string): Promise<PreviousRevision | null> {
    const career = await tx.career.findUnique({
      where: { id: careerId },
      select: { currentRevision: { select: { id: true, number: true } } },
    });
    return career?.currentRevision ?? null;
  }

  async lastRevisionNumber(tx: Tx, careerId: string): Promise<number> {
    const { _max: max } = await tx.catalogRevision.aggregate({
      where: { careerId },
      _max: { number: true },
    });
    return max.number ?? 0;
  }

  async existingUserIds(tx: Tx, ids: readonly string[]): Promise<Set<string>> {
    const rows = await tx.user.findMany({
      where: { id: { in: [...ids] } },
      select: { id: true },
    });
    return new Set(rows.map((row) => row.id));
  }

  async insertRevision(tx: Tx, revision: NewRevisionRow): Promise<void> {
    await tx.catalogRevision.create({ data: { ...revision, status: 'published' } });
  }

  async insertContent(tx: Tx, content: WriterContent): Promise<void> {
    await tx.stage.createMany({ data: content.stages });
    await tx.task.createMany({ data: content.tasks });
    await tx.question.createMany({ data: content.questions });
    await tx.questionOption.createMany({ data: content.options });
    await tx.material.createMany({
      data: content.materials.map((material) => ({
        id: material.id,
        stageId: material.stageId,
        position: material.position,
        title: material.title,
        kind: material.kind,
        durationMinutes: material.durationMinutes,
        source: material.source,
        price: material.price,
        affiliate: material.affiliate,
        url: material.url,
      })),
    });
    await tx.certification.createMany({ data: content.certifications });
    await tx.stageRecommendation.createMany({ data: content.recommendations });
  }

  async carryRecommendationState(
    tx: Tx,
    fromRevisionId: string,
    toRevisionId: string,
  ): Promise<void> {
    await tx.$executeRaw`
      update stage_recommendations as fresh
      set hidden_at = previous.hidden_at
      from stages fresh_stage, stages previous_stage, stage_recommendations previous
      where fresh.stage_id = fresh_stage.id
        and fresh_stage.revision_id = ${toRevisionId}
        and previous.stage_id = previous_stage.id
        and previous_stage.revision_id = ${fromRevisionId}
        and previous_stage.lineage_id = fresh_stage.lineage_id
        and previous.mentor_id = fresh.mentor_id
        and previous.material_title = fresh.material_title
        and previous.quote = fresh.quote
        and previous.hidden_at is not null`;
    await tx.$executeRaw`
      insert into recommendation_feedback (recommendation_id, user_id, helped, reported, updated_at)
      select fresh.id, feedback.user_id, feedback.helped, feedback.reported, feedback.updated_at
      from stage_recommendations fresh
      join stages fresh_stage on fresh_stage.id = fresh.stage_id
      join stages previous_stage
        on previous_stage.lineage_id = fresh_stage.lineage_id
        and previous_stage.revision_id = ${fromRevisionId}
      join stage_recommendations previous on previous.stage_id = previous_stage.id
      join recommendation_feedback feedback on feedback.recommendation_id = previous.id
      where fresh_stage.revision_id = ${toRevisionId}
        and previous.mentor_id = fresh.mentor_id
        and previous.material_title = fresh.material_title
        and previous.quote = fresh.quote
      on conflict (recommendation_id, user_id) do nothing`;
    await tx.$executeRaw`
      update moderation_cases as moderation_case
      set target_id = fresh.id
      from stage_recommendations fresh, stages fresh_stage, stages previous_stage,
        stage_recommendations previous
      where moderation_case.target_type = 'recommendation'
        and moderation_case.status = 'open'
        and moderation_case.target_id = previous.id
        and previous.stage_id = previous_stage.id
        and previous_stage.revision_id = ${fromRevisionId}
        and fresh.stage_id = fresh_stage.id
        and fresh_stage.revision_id = ${toRevisionId}
        and previous_stage.lineage_id = fresh_stage.lineage_id
        and previous.mentor_id = fresh.mentor_id
        and previous.material_title = fresh.material_title
        and previous.quote = fresh.quote`;
  }

  async makeCurrent(
    tx: Tx,
    revision: NewRevisionRow,
    previous: PreviousRevision | null,
  ): Promise<void> {
    if (previous) {
      await tx.catalogRevision.update({
        where: { id: previous.id },
        data: { status: 'superseded' },
      });
    }
    await tx.career.update({
      where: { id: revision.careerId },
      data: {
        currentRevisionId: revision.id,
        summary: revision.summary,
        dayToDay: revision.dayToDay,
        totalStages: revision.totalStages,
      },
    });
  }
}
