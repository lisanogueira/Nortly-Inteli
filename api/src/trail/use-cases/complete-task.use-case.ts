import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError, UnprocessableError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { newId } from '../../common/ids';
import { productRules } from '../../config/product-rules';
import { CONTENT_REPOSITORY, type ContentRepository, type TaskContent } from '../../content';
import { DatabaseService } from '../../database/database.service';
import { retryOnUniqueViolation } from '../../database/retry-unique-violation';
import type { Tx } from '../../database/tx';
import { StudyDays, XpLedger } from '../../progress';
import { gradeQuiz } from '../domain/quiz';
import type { QuizAnswer, QuizResult } from '../dtos/task.dto';
import {
  TASK_ATTEMPT_REPOSITORY,
  type TaskAttemptRepository,
} from '../interfaces/task-attempt.repository';
import { requireOpenTask } from '../task-access';
import { Trails } from '../trails';

interface Rewards {
  granted: boolean;
  bonusXp: number;
  streakCounted: boolean;
}

@Injectable()
export class CompleteTaskUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(Trails) private readonly trails: Trails,
    @Inject(CONTENT_REPOSITORY) private readonly content: ContentRepository,
    @Inject(TASK_ATTEMPT_REPOSITORY) private readonly attempts: TaskAttemptRepository,
    @Inject(XpLedger) private readonly ledger: XpLedger,
    @Inject(StudyDays) private readonly studyDays: StudyDays,
  ) {}

  execute(userId: string, taskId: string, answers: QuizAnswer[]): Promise<QuizResult> {
    return retryOnUniqueViolation(() =>
      this.database.transaction((tx) => this.run(tx, userId, taskId, answers)),
    );
  }

  private async run(
    tx: Tx,
    userId: string,
    taskId: string,
    answers: QuizAnswer[],
  ): Promise<QuizResult> {
    const now = this.clock.now();
    const before = await this.trails.require(tx, userId);
    const entry = requireOpenTask(before.state, taskId);
    const task = await this.content.findTask(tx, taskId);
    if (!task) throw new NotFoundError('Task not found', 'task_not_found');
    const score = gradeQuiz(task.questions, answers);
    if (!score) throw new UnprocessableError('invalid_answers', 'Answers do not match the quiz');
    const passed = score.correctCount >= productRules.quizPassingScore;
    const levelBefore = (await this.ledger.totals(tx, userId, now)).level.level;
    await this.attempts.create(tx, {
      id: newId(),
      userId,
      taskId,
      correctCount: score.correctCount,
      total: score.total,
      passed,
      attemptedAt: now,
    });
    const rewards =
      passed && entry.status !== 'done'
        ? await this.reward(tx, userId, task, score, now)
        : { granted: false, bonusXp: 0, streakCounted: false };
    const after = await this.trails.require(tx, userId);
    const totals = await this.ledger.totals(tx, userId, now);
    const streakDays = (await this.studyDays.streak(tx, userId, now)).current;
    return {
      passed,
      correctCount: score.correctCount,
      total: score.total,
      passingScore: productRules.quizPassingScore,
      xpEarned: rewards.granted ? task.xp : 0,
      bonusXp: rewards.bonusXp,
      streakCounted: rewards.streakCounted,
      streakDays,
      newLevel: totals.level.level > levelBefore ? totals.level.level : null,
      nextTaskId: passed ? (after.state.nextTask?.id ?? null) : null,
      trailCompleted: rewards.granted && after.state.completed,
      alreadyCompleted: passed && !rewards.granted,
    };
  }

  private async reward(
    tx: Tx,
    userId: string,
    task: TaskContent,
    score: { correctCount: number; total: number },
    now: Date,
  ): Promise<Rewards> {
    const granted = await this.ledger.award(tx, userId, {
      kind: 'task',
      sourceId: task.lineageId,
      title: task.title,
      detail: `Tarefa · quiz ${score.correctCount} de ${score.total}`,
      xp: task.xp,
      occurredAt: now,
    });
    if (!granted) return { granted: false, bonusXp: 0, streakCounted: false };
    const { state } = await this.trails.require(tx, userId);
    const stage = state.stages.find((candidate) => candidate.stage.id === task.stageId);
    let bonusXp = 0;
    if (stage?.done) {
      const stageGranted = await this.ledger.award(tx, userId, {
        kind: 'stage',
        sourceId: stage.stage.lineageId,
        title: `Etapa ${stage.stage.title}`,
        detail: 'Etapa concluída',
        xp: productRules.stageCompletedBonusXp,
        occurredAt: now,
      });
      if (stageGranted) bonusXp += productRules.stageCompletedBonusXp;
    }
    const day = await this.studyDays.record(tx, userId, { kind: 'task', occurredAt: now });
    return { granted: true, bonusXp: bonusXp + day.bonusXp, streakCounted: day.streakCounted };
  }
}
