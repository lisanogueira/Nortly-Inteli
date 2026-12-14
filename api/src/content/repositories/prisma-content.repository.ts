import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import type { Prisma } from '../../database/generated/prisma/client';
import type { Tx } from '../../database/tx';
import type {
  CareerOutline,
  ContentRepository,
  DiscoveryQuestionContent,
  StageOutline,
  StageResources,
  TaskContent,
  TaskOutline,
} from '../interfaces/content.repository';

const weightsSchema = z.record(z.string(), z.number());

const byPosition = { orderBy: { position: 'asc' } } as const;

const taskOutlineSelect = {
  id: true,
  lineageId: true,
  stageId: true,
  position: true,
  title: true,
  headline: true,
  xp: true,
  minutes: true,
  mentorId: true,
} as const;

const stageInclude = {
  tasks: { ...byPosition, select: taskOutlineSelect },
} as const;

interface StageRow {
  id: string;
  lineageId: string;
  careerId: string;
  index: number;
  title: string;
  description: string;
  tasks: TaskOutline[];
}

interface CurrentRevision {
  id: string;
  summary: string;
  dayToDay: string[];
  totalStages: number;
}

interface CareerRow {
  id: string;
  name: string;
  published: boolean;
  summary: string;
  dayToDay: string[];
  totalStages: number;
}

function toStage(stage: StageRow): StageOutline {
  return {
    id: stage.id,
    lineageId: stage.lineageId,
    careerId: stage.careerId,
    index: stage.index,
    title: stage.title,
    description: stage.description,
    tasks: stage.tasks,
  };
}

function toCareer(
  career: CareerRow,
  revision: CurrentRevision | null,
  stages: StageRow[],
): CareerOutline {
  return {
    id: career.id,
    name: career.name,
    published: career.published,
    summary: revision?.summary ?? career.summary,
    dayToDay: revision?.dayToDay ?? career.dayToDay,
    totalStages: revision?.totalStages ?? career.totalStages,
    revisionId: revision?.id ?? null,
    stages: stages.map(toStage),
  };
}

@Injectable()
export class PrismaContentRepository implements ContentRepository {
  async listCareers(tx: Tx): Promise<CareerOutline[]> {
    const careers = await tx.career.findMany({
      orderBy: { position: 'asc' },
      include: { currentRevision: true },
    });
    const where: Prisma.StageWhereInput = {
      OR: careers.flatMap((career) =>
        career.currentRevisionId === null
          ? []
          : [{ careerId: career.id, revisionId: career.currentRevisionId }],
      ),
    };
    const stages = await tx.stage.findMany({
      where,
      orderBy: { index: 'asc' },
      include: stageInclude,
    });
    return careers.map((career) =>
      toCareer(
        career,
        career.currentRevision,
        stages.filter((stage) => stage.careerId === career.id),
      ),
    );
  }

  async findCareer(tx: Tx, careerId: string): Promise<CareerOutline | null> {
    const career = await tx.career.findUnique({
      where: { id: careerId },
      include: { currentRevision: true },
    });
    if (!career) return null;
    const revision = career.currentRevision;
    const stages = revision
      ? await tx.stage.findMany({
          where: { careerId, revisionId: revision.id },
          orderBy: { index: 'asc' },
          include: stageInclude,
        })
      : [];
    return toCareer(career, revision, stages);
  }

  async findTask(tx: Tx, taskId: string): Promise<TaskContent | null> {
    const task = await tx.task.findUnique({ where: { id: taskId } });
    if (!task) return null;
    const stage = await tx.stage.findUniqueOrThrow({
      where: { id: task.stageId },
      select: { careerId: true },
    });
    const mentor = task.mentorId
      ? await tx.user.findUnique({ where: { id: task.mentorId }, select: { name: true } })
      : null;
    const questions = await tx.question.findMany({
      where: { taskId: task.id },
      ...byPosition,
      include: { options: { ...byPosition } },
    });
    return {
      id: task.id,
      lineageId: task.lineageId,
      stageId: task.stageId,
      careerId: stage.careerId,
      position: task.position,
      title: task.title,
      headline: task.headline,
      xp: task.xp,
      minutes: task.minutes,
      mentorId: task.mentorId,
      topic: task.topic,
      readingMinutes: task.readingMinutes,
      reading: task.reading,
      mentorName: mentor?.name ?? null,
      questions: questions.map((question) => ({
        id: question.id,
        prompt: question.prompt,
        correctOptionId: question.correctOptionId,
        explanation: question.explanation,
        options: question.options.map((option) => ({ id: option.id, label: option.label })),
      })),
    };
  }

  async findStageResources(tx: Tx, stageId: string): Promise<StageResources> {
    const materials = await tx.material.findMany({
      where: { stageId, OR: [{ partnerId: null }, { partner: { active: true } }] },
      ...byPosition,
    });
    const certifications = await tx.certification.findMany({ where: { stageId }, ...byPosition });
    const recommendation = await tx.stageRecommendation.findFirst({
      where: { stageId, hiddenAt: null },
      include: { mentor: { select: { name: true } } },
    });
    return {
      materials: materials.map((material) => ({
        id: material.id,
        title: material.title,
        kind: material.kind,
        durationMinutes: material.durationMinutes,
        source: material.source,
        price: material.price,
        affiliate: material.affiliate,
        url: material.url,
      })),
      certifications: certifications.map((certification) => ({
        id: certification.id,
        name: certification.name,
        issuer: certification.issuer,
        price: certification.price,
        url: certification.url,
      })),
      recommendation: recommendation && {
        id: recommendation.id,
        mentorId: recommendation.mentorId,
        mentorName: recommendation.mentor.name,
        materialTitle: recommendation.materialTitle,
        quote: recommendation.quote,
      },
    };
  }

  async listDiscoveryQuestions(tx: Tx): Promise<DiscoveryQuestionContent[]> {
    const questions = await tx.discoveryQuestion.findMany({
      orderBy: { position: 'asc' },
      include: { options: { ...byPosition } },
    });
    return questions.map((question) => ({
      id: question.id,
      prompt: question.prompt,
      options: question.options.map((option) => ({
        id: option.id,
        label: option.label,
        weights: weightsSchema.parse(option.weights),
      })),
    }));
  }
}
