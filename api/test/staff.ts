import type supertest from 'supertest';
import { normalizeEmail } from '../src/common/email';
import { newId } from '../src/common/ids';
import { ENV, type Env } from '../src/config/env';
import { DatabaseService } from '../src/database/database.service';
import {
  adminSessionCookieName,
  STAFF_MEMBER_REPOSITORY,
  StaffSessions,
  type StaffMemberRecord,
  type StaffMemberRepository,
  type StaffRole,
  type StaffSessionStage,
} from '../src/staff';
import { recoveryCodeHash } from '../src/staff/domain/recovery-codes';
import { generateSecret, totpCode } from '../src/staff/domain/totp';
import { SECRET_CIPHER, type SecretCipher } from '../src/staff/interfaces/secret-cipher';
import type { TestApp } from './app';

export interface StaffMemberOverrides {
  email?: string;
  name?: string;
}

export interface StaffSessionOptions {
  stage?: StaffSessionStage;
  mfaVerifiedAt?: Date | null;
}

export type StaffAgentOptions = StaffMemberOverrides & StaffSessionOptions;

export interface StaffSessionDates {
  lastActivityAt?: Date;
  absoluteExpiresAt?: Date;
  mfaVerifiedAt?: Date | null;
}

export type StaffMutationMethod = 'post' | 'put' | 'patch' | 'delete';

export interface StaffAgent {
  member: StaffMemberRecord;
  sessionId: string;
  token: string;
  csrfToken: string;
  cookie: string;
  origin: string;
  agent: supertest.Agent;
  mutate(method: StaffMutationMethod, path: string): supertest.Test;
}

export async function createStaffMember(
  testApp: TestApp,
  role: StaffRole,
  overrides: StaffMemberOverrides = {},
): Promise<StaffMemberRecord> {
  const id = newId();
  const nest = testApp.app;
  return nest.get(DatabaseService).transaction((tx) =>
    nest.get<StaffMemberRepository>(STAFF_MEMBER_REPOSITORY).insert(tx, {
      id,
      email: normalizeEmail(overrides.email ?? `${id}@nortly.dev`),
      name: overrides.name ?? (role === 'founder' ? 'Fundadora' : 'Revisor'),
      role,
      createdAt: new Date(),
    }),
  );
}

export async function staffAgentFor(
  testApp: TestApp,
  member: StaffMemberRecord,
  options: StaffSessionOptions = {},
): Promise<StaffAgent> {
  const nest = testApp.app;
  const stage = options.stage ?? 'active';
  const at = new Date();
  const defaultMfaVerifiedAt = stage === 'active' ? at : null;
  const mfaVerifiedAt =
    options.mfaVerifiedAt === undefined ? defaultMfaVerifiedAt : options.mfaVerifiedAt;
  const issued = await nest.get(DatabaseService).transaction(async (tx) => {
    const opened = await nest.get(StaffSessions).open(tx, { memberId: member.id, at, stage });
    await tx.staffSession.update({
      where: { id: opened.session.id },
      data: { mfaVerifiedAt },
    });
    return opened;
  });
  const cookie = `${adminSessionCookieName}=${issued.token}`;
  const origin = nest.get<Env>(ENV).ADMIN_ORIGINS[0] ?? '';
  const agent = testApp.request().set('Cookie', cookie);
  return {
    member,
    sessionId: issued.session.id,
    token: issued.token,
    csrfToken: issued.csrfToken,
    cookie,
    origin,
    agent,
    mutate: (method, path) =>
      agent[method](path).set('Origin', origin).set('x-admin-csrf', issued.csrfToken),
  };
}

export async function staffAgent(
  testApp: TestApp,
  role: StaffRole,
  options: StaffAgentOptions = {},
): Promise<StaffAgent> {
  const { stage, mfaVerifiedAt, ...overrides } = options;
  const member = await createStaffMember(testApp, role, overrides);
  return staffAgentFor(testApp, member, {
    ...(stage === undefined ? {} : { stage }),
    ...(mfaVerifiedAt === undefined ? {} : { mfaVerifiedAt }),
  });
}

export function founderAgent(testApp: TestApp, options: StaffAgentOptions = {}) {
  return staffAgent(testApp, 'founder', options);
}

export function reviewerAgent(testApp: TestApp, options: StaffAgentOptions = {}) {
  return staffAgent(testApp, 'reviewer', options);
}

export async function setStaffSessionDates(
  testApp: TestApp,
  sessionId: string,
  dates: StaffSessionDates,
): Promise<void> {
  await testApp.app
    .get(DatabaseService)
    .transaction((tx) => tx.staffSession.update({ where: { id: sessionId }, data: dates }));
}

export async function revokeStaffMember(testApp: TestApp, memberId: string): Promise<void> {
  await testApp.app.get(DatabaseService).transaction((tx) =>
    tx.staffMember.update({
      where: { id: memberId },
      data: { status: 'revoked', revokedAt: new Date() },
    }),
  );
}

export async function staffSessionRow(testApp: TestApp, sessionId: string) {
  return testApp.app
    .get(DatabaseService)
    .transaction((tx) => tx.staffSession.findUniqueOrThrow({ where: { id: sessionId } }));
}

export function minutesBefore(minutes: number, from: Date = new Date()): Date {
  return new Date(from.getTime() - minutes * 60_000);
}

export async function enrollStaffMfa(
  testApp: TestApp,
  memberId: string,
  enrolledAt: Date = new Date(),
): Promise<void> {
  await testApp.app
    .get(DatabaseService)
    .transaction((tx) =>
      tx.staffMfa.create({ data: { memberId, secret: 'test-cipher', enrolledAt } }),
    );
}

export async function enrollStaffTotp(
  testApp: TestApp,
  memberId: string,
  enrolledAt: Date = new Date(),
): Promise<string> {
  const secret = generateSecret();
  const cipher = testApp.app.get<SecretCipher>(SECRET_CIPHER);
  await testApp.app.get(DatabaseService).transaction((tx) =>
    tx.staffMfa.create({
      data: { memberId, secret: cipher.encrypt(secret), enrolledAt },
    }),
  );
  return secret;
}

export function totpFor(secret: string, at: Date = new Date()): string {
  return totpCode(secret, at);
}

export async function staffAuditActions(testApp: TestApp, targetId: string): Promise<string[]> {
  const rows = await testApp.app
    .get(DatabaseService)
    .transaction((tx) =>
      tx.auditEvent.findMany({ where: { targetId }, orderBy: [{ at: 'asc' }, { id: 'asc' }] }),
    );
  return rows.map((row) => row.action);
}

export async function seedStaffRecoveryCodes(
  testApp: TestApp,
  memberId: string,
  codes: string[],
): Promise<void> {
  await testApp.app.get(DatabaseService).transaction((tx) =>
    tx.staffRecoveryCode.createMany({
      data: codes.map((code) => ({ id: newId(), memberId, codeHash: recoveryCodeHash(code) })),
    }),
  );
}
