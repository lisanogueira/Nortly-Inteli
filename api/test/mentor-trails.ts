import type supertest from 'supertest';
import type { UserRecord } from '../src/auth';
import { DatabaseService } from '../src/database/database.service';
import {
  MentorTrailDecisions,
  SubmitMentorTrailUseCase,
  type TrailDecisionAction,
} from '../src/mentorship';
import type { TestApp } from './app';
import { verifyMentor } from './mentorship';
import { testDecisionActor } from './mentorship-setup';
import { createUser } from './session';
import type { StaffAgent } from './staff';

export interface TrailSubmission {
  name?: string;
  career?: string;
  steps?: string[];
}

export async function verifiedMentor(
  testApp: TestApp,
  overrides: { name?: string; email?: string } = {},
): Promise<UserRecord> {
  const user = await createUser(testApp, { onboardingCompletedAt: new Date(), ...overrides });
  await verifyMentor(testApp, user.id);
  return user;
}

export async function submitTrailAs(
  testApp: TestApp,
  mentorId: string,
  submission: TrailSubmission = {},
): Promise<string> {
  const { trail } = await testApp.app.get(SubmitMentorTrailUseCase).execute(mentorId, {
    name: submission.name ?? 'Minha trilha',
    career: submission.career ?? 'eixo-prova',
    steps: submission.steps ?? ['APIs', 'Filas'],
  });
  return trail?.id ?? '';
}

export async function decideTrailAs(
  testApp: TestApp,
  trailId: string,
  decision: TrailDecisionAction,
  at: Date = new Date(),
  actorId: string = testDecisionActor.id,
): Promise<string> {
  const decisions = testApp.app.get(MentorTrailDecisions);
  const outcome = await testApp.app.get(DatabaseService).transaction(async (tx) => {
    const current = await decisions.trail(tx, trailId);
    return decisions.decideTrail(
      tx,
      {
        trailId,
        decision,
        message: decision === 'approved' ? null : 'Detalhe melhor as etapas da trilha',
        version: current.version,
        actor: { ...testDecisionActor, id: actorId },
      },
      at,
    );
  });
  return outcome.decision.id;
}

let trailRequestSequence = 0;

export function nextTrailKey(): string {
  trailRequestSequence += 1;
  return `trail-${trailRequestSequence.toString().padStart(6, '0')}`;
}

export function decideTrailOverHttp(
  reviewer: StaffAgent,
  trailId: string,
  body: { decision: TrailDecisionAction; message?: string; version?: number },
  key: string = nextTrailKey(),
): supertest.Test {
  return reviewer
    .mutate('post', `/admin/mentor-trails/${trailId}/decision`)
    .set('Idempotency-Key', key)
    .send({ version: 1, ...body });
}
