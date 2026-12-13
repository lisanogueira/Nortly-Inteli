import { demoIdentity } from '../auth';
import { PrismaUserRepository } from '../auth/repositories/prisma-user.repository';
import type { Clock } from '../common/clock';
import { addDays, dayKey, startOfDay } from '../common/sao-paulo-time';
import { PrismaContentRepository } from '../content/repositories/prisma-content.repository';
import { OnboardingWriter, type OnboardingAnswers } from '../onboarding';
import { PrismaOnboardingProfileRepository } from '../onboarding/repositories/prisma-onboarding-profile.repository';
import { CompleteTimerUseCase, StudyDays, XpLedger } from '../progress';
import { PrismaStudyActivityRepository } from '../progress/repositories/prisma-study-activity.repository';
import { PrismaXpEventRepository } from '../progress/repositories/prisma-xp-event.repository';
import { CompleteTaskUseCase, Trails } from '../trail';
import { PrismaEnrollmentRepository } from '../trail/repositories/prisma-enrollment.repository';
import { PrismaRecommendationFeedbackRepository } from '../trail/repositories/prisma-recommendation-feedback.repository';
import { PrismaTaskAttemptRepository } from '../trail/repositories/prisma-task-attempt.repository';
import type { DatabaseService } from './database.service';
import type { SeedMentor } from './seed-mentors';
import type { Tx } from './tx';

const timerSeconds = 900;
const studyHour = 19;
const studyMinute = 30;
const minutesPerHour = 60;
const millisecondsPerMinute = 60_000;
const firstRunLength = 12;
const firstRunEndsDaysAgo = 30;
const firstRunTaskDays = 7;
const secondRunLength = 6;
const secondRunTaskDays = [1, 3, 5, 6];

export class SeedClock implements Clock {
  constructor(private current: Date) {}

  set(at: Date): void {
    this.current = at;
  }

  now(): Date {
    return new Date(this.current.getTime());
  }
}

export interface SeedKit {
  clock: SeedClock;
  users: PrismaUserRepository;
  content: PrismaContentRepository;
  trails: Trails;
  writer: OnboardingWriter;
  completeTask: CompleteTaskUseCase;
  completeTimer: CompleteTimerUseCase;
  feedback: PrismaRecommendationFeedbackRepository;
}

export function createSeedKit(tx: Tx, now: Date): SeedKit {
  const clock = new SeedClock(now);
  const database: Pick<DatabaseService, 'transaction'> = { transaction: (fn) => fn(tx) };
  const users = new PrismaUserRepository();
  const content = new PrismaContentRepository();
  const attempts = new PrismaTaskAttemptRepository();
  const trails = new Trails(content, new PrismaEnrollmentRepository(), attempts);
  const ledger = new XpLedger(new PrismaXpEventRepository());
  const studyDays = new StudyDays(new PrismaStudyActivityRepository(), ledger);
  return {
    clock,
    users,
    content,
    trails,
    writer: new OnboardingWriter(users, content, new PrismaOnboardingProfileRepository(), trails),
    completeTask: new CompleteTaskUseCase(
      database,
      clock,
      trails,
      content,
      attempts,
      ledger,
      studyDays,
    ),
    completeTimer: new CompleteTimerUseCase(database, clock, studyDays),
    feedback: new PrismaRecommendationFeedbackRepository(),
  };
}

export function phoneForIndex(index: number): string {
  return `+55119999901${String(index).padStart(2, '0')}`;
}

export function studyMoment(day: string): Date {
  const offset = (studyHour * minutesPerHour + studyMinute) * millisecondsPerMinute;
  return new Date(startOfDay(day).getTime() + offset);
}

export async function completeNextTask(
  kit: SeedKit,
  tx: Tx,
  userId: string,
  at: Date,
  perfect: boolean,
): Promise<void> {
  const { state } = await kit.trails.require(tx, userId);
  if (!state.nextTask) throw new Error('The trail has no task left to complete');
  const task = await kit.content.findTask(tx, state.nextTask.id);
  if (!task) throw new Error(`Task ${state.nextTask.id} is missing`);
  const answers = task.questions.map((question, index) => {
    const mistake = !perfect && index === task.questions.length - 1;
    const wrong = question.options.find((option) => option.id !== question.correctOptionId);
    return {
      questionId: question.id,
      optionId: mistake && wrong ? wrong.id : question.correctOptionId,
    };
  });
  kit.clock.set(at);
  await kit.completeTask.execute(userId, task.id, answers);
}

export async function onboardMentors(
  kit: SeedKit,
  tx: Tx,
  mentors: SeedMentor[],
  now: Date,
): Promise<void> {
  const at = studyMoment(addDays(dayKey(now), -firstRunEndsDaysAgo - firstRunLength - 5));
  for (const [index, mentor] of mentors.entries()) {
    const record = await kit.users.findById(tx, mentor.id);
    if (!record) throw new Error(`Mentor ${mentor.id} is missing`);
    await kit.writer.apply(tx, record, onboardingAnswers(mentor.name, phoneForIndex(index)), at);
  }
}

export function onboardingAnswers(
  nickname: string,
  phone: string,
  careerId = 'eixo-prova',
): OnboardingAnswers {
  return {
    nickname,
    phone,
    level: 'works-in-tech',
    startingPoint: 'other-area',
    knowsGoal: true,
    careerId,
    reminderTime: null,
    discoveryAnswers: [],
  };
}

export async function seedAna(kit: SeedKit, tx: Tx, now: Date): Promise<void> {
  const ana = await kit.users.findByEmail(tx, demoIdentity.email);
  if (!ana) throw new Error('Ana is missing');
  const today = dayKey(now);
  const firstRunStart = addDays(today, -firstRunEndsDaysAgo - firstRunLength + 1);
  await kit.writer.apply(
    tx,
    ana,
    {
      nickname: 'Ana',
      phone: '+5511999990000',
      level: 'tried-alone',
      startingPoint: 'other-area',
      knowsGoal: true,
      careerId: 'eixo-prova',
      reminderTime: '19:30',
      discoveryAnswers: [],
    },
    studyMoment(addDays(firstRunStart, -1)),
  );
  let tasksDone = 0;
  const act = async (day: string, asTask: boolean): Promise<void> => {
    const at = studyMoment(day);
    if (asTask) {
      await completeNextTask(kit, tx, ana.id, at, tasksDone % 2 === 0);
      tasksDone += 1;
      return;
    }
    kit.clock.set(at);
    await kit.completeTimer.execute(ana.id, timerSeconds);
  };
  for (let index = 0; index < firstRunLength; index += 1) {
    await act(addDays(firstRunStart, index), index + 1 <= firstRunTaskDays);
  }
  const secondRunStart = addDays(today, -secondRunLength);
  for (let index = 0; index < secondRunLength; index += 1) {
    await act(addDays(secondRunStart, index), secondRunTaskDays.includes(index + 1));
  }
}
