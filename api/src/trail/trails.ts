import { Inject, Injectable } from '@nestjs/common';
import { ConflictError, UnprocessableError } from '../common/app-error';
import {
  CONTENT_REPOSITORY,
  type CareerOutline,
  type ContentRepository,
  type StageOutline,
} from '../content';
import type { Tx } from '../database/tx';
import { summarizeAttempts, type TaskProgress } from './domain/task-progress';
import {
  buildTrailState,
  type StageStateOf,
  type TaskStateOf,
  type TrailStateOf,
} from './domain/trail-state';
import {
  ENROLLMENT_REPOSITORY,
  type EnrollmentRepository,
} from './interfaces/enrollment.repository';
import {
  TASK_ATTEMPT_REPOSITORY,
  type TaskAttemptRepository,
} from './interfaces/task-attempt.repository';

export type TaskState = TaskStateOf<StageOutline>;
export type StageState = StageStateOf<StageOutline>;
export type TrailState = TrailStateOf<StageOutline>;

export interface TrailAchievements {
  completedTrail: boolean;
  completedMentorTask: boolean;
  closedStage: boolean;
}

export interface LoadedTrail {
  career: CareerOutline;
  state: TrailState;
}

@Injectable()
export class Trails {
  constructor(
    @Inject(CONTENT_REPOSITORY) private readonly content: ContentRepository,
    @Inject(ENROLLMENT_REPOSITORY) private readonly enrollments: EnrollmentRepository,
    @Inject(TASK_ATTEMPT_REPOSITORY) private readonly attempts: TaskAttemptRepository,
  ) {}

  async enroll(tx: Tx, userId: string, careerId: string, at: Date): Promise<void> {
    const career = await this.content.findCareer(tx, careerId);
    if (!career?.revisionId) {
      throw new UnprocessableError('career_unavailable', 'Career has no published trail');
    }
    await this.enrollments.enroll(tx, userId, careerId, at);
  }

  careerIdOf(tx: Tx, userId: string): Promise<string | null> {
    return this.enrollments.findCareerId(tx, userId);
  }

  async load(tx: Tx, userId: string): Promise<LoadedTrail | null> {
    const enrollment = await this.enrollments.find(tx, userId);
    if (!enrollment) return null;
    const career = await this.content.findCareer(tx, enrollment.careerId);
    if (!career) return null;
    const progress = await this.progressOf(tx, userId);
    return { career, state: buildTrailState(career, progress) };
  }

  async progressOf(tx: Tx, userId: string): Promise<Map<string, TaskProgress>> {
    return summarizeAttempts(await this.attempts.listByUser(tx, userId));
  }

  async achievementsOf(tx: Tx, userId: string): Promise<TrailAchievements> {
    const progress = await this.progressOf(tx, userId);
    const careers = await this.content.listCareers(tx);
    const states = careers
      .filter((career) =>
        career.stages.some((stage) => stage.tasks.some((task) => progress.has(task.lineageId))),
      )
      .map((career) => buildTrailState(career, progress));
    return {
      completedTrail: states.some((state) => state.completed),
      closedStage: states.some((state) => state.stages.some((stage) => stage.done)),
      completedMentorTask: states.some((state) =>
        state.stages.some((stage) =>
          stage.tasks.some((task) => task.status === 'done' && task.task.mentorId !== null),
        ),
      ),
    };
  }

  async require(tx: Tx, userId: string): Promise<LoadedTrail> {
    const loaded = await this.load(tx, userId);
    if (!loaded) throw new ConflictError('onboarding_required', 'Onboarding is required');
    return loaded;
  }
}
