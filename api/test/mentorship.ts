import type supertest from 'supertest';
import { PASSWORD_HASHER, type PasswordHasher, type UserRecord } from '../src/auth';
import { DatabaseService } from '../src/database/database.service';
import {
  ApplyMentorshipUseCase,
  MentorshipDecisions,
  type ApplicationDecision,
} from '../src/mentorship';
import { Trails } from '../src/trail';
import type { TestApp } from './app';
import { testMentor } from './catalog-data';
import { application, decisionFor, fullChecklist } from './mentorship-setup';
import { createUser, seedPassword, signIn } from './session';
import type { StaffAgent } from './staff';

export async function verifyMentor(
  testApp: TestApp,
  userId: string,
  at: Date = new Date(),
  linkedinUrl: string = application.linkedinUrl,
): Promise<void> {
  await testApp.app.get(ApplyMentorshipUseCase).execute(userId, { ...application, linkedinUrl });
  const decisions = testApp.app.get(MentorshipDecisions);
  await testApp.app.get(DatabaseService).transaction(async (tx) => {
    const current = await decisions.application(tx, userId);
    await decisions.decideApplication(tx, decisionFor(userId, 'verified', current.version), at);
  });
}

export async function adminAgent(testApp: TestApp): Promise<supertest.Agent> {
  const admin = await createUser(testApp, { name: 'Admin', role: 'admin' });
  return signIn(testApp, admin.email);
}

export async function carlaAgent(
  testApp: TestApp,
): Promise<{ agent: supertest.Agent; user: UserRecord }> {
  const nest = testApp.app;
  const passwordHash = await nest.get<PasswordHasher>(PASSWORD_HASHER).hash(seedPassword);
  const database = nest.get(DatabaseService);
  const row = await database.transaction((tx) =>
    tx.user.update({
      where: { id: testMentor.id },
      data: { passwordHash, onboardingCompletedAt: new Date() },
    }),
  );
  await database.transaction((tx) => nest.get(Trails).enroll(tx, row.id, 'eixo-prova', new Date()));
  await verifyMentor(testApp, row.id, new Date(), 'linkedin.com/in/carla-menezes');
  const agent = await signIn(testApp, row.email);
  await agent.post('/profile/connections/github').send({ handle: 'carla-menezes' }).expect(200);
  const user: UserRecord = {
    id: row.id,
    email: row.email,
    name: row.name,
    phone: row.phone,
    passwordHash: row.passwordHash,
    provider: row.provider,
    role: row.role,
    onboardingCompletedAt: row.onboardingCompletedAt,
  };
  return { agent, user };
}

export interface CandidateOptions {
  name?: string;
  email?: string;
}

export async function applyAsCandidate(
  testApp: TestApp,
  options: CandidateOptions = {},
): Promise<UserRecord> {
  const user = await createUser(testApp, {
    ...(options.name === undefined ? {} : { name: options.name }),
    ...(options.email === undefined ? {} : { email: options.email }),
    onboardingCompletedAt: new Date(),
  });
  await testApp.app.get(ApplyMentorshipUseCase).execute(user.id, application);
  return user;
}

export interface MentorshipDates {
  submittedAt?: Date;
  decidedAt?: Date | null;
}

export async function setMentorshipDates(
  testApp: TestApp,
  userId: string,
  dates: MentorshipDates,
): Promise<void> {
  await testApp.app.get(DatabaseService).transaction(async (tx) => {
    const row = await tx.mentorship.update({ where: { userId }, data: dates });
    if (row.currentApplicationId) {
      await tx.mentorshipApplication.update({
        where: { id: row.currentApplicationId },
        data: dates,
      });
    }
  });
}

export async function decideAs(
  testApp: TestApp,
  userId: string,
  decision: ApplicationDecision,
  at: Date = new Date(),
  actorId?: string,
): Promise<string> {
  const decisions = testApp.app.get(MentorshipDecisions);
  const outcome = await testApp.app.get(DatabaseService).transaction(async (tx) => {
    const current = await decisions.application(tx, userId);
    const input = decisionFor(userId, decision, current.version);
    const actor = actorId === undefined ? input.actor : { ...input.actor, id: actorId };
    return decisions.decideApplication(tx, { ...input, actor }, at);
  });
  return outcome.decision.id;
}

const httpDecisionBodies = {
  verified: { decision: 'verified', checklist: fullChecklist },
  refused: { decision: 'refused', reason: 'Perfil sem experiência na área' },
} as const;

let httpDecisionSequence = 0;

export function decideOverHttp(
  reviewer: StaffAgent,
  userId: string,
  decision: ApplicationDecision,
  version = 1,
): supertest.Test {
  httpDecisionSequence += 1;
  return reviewer
    .mutate('post', `/admin/mentorships/${userId}/decision`)
    .set('Idempotency-Key', `decision-${httpDecisionSequence.toString().padStart(6, '0')}`)
    .send({ ...httpDecisionBodies[decision], version });
}
