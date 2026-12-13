import { parseArgs } from 'node:util';
import { AuditTrail } from '../audit/audit-trail';
import { PrismaAuditRepository } from '../audit/repositories/prisma-audit.repository';
import { normalizeEmail } from '../common/email';
import { newId } from '../common/ids';
import { PrismaStaffMemberRepository } from '../staff/repositories/prisma-staff-member.repository';
import { PrismaStaffMfaRepository } from '../staff/repositories/prisma-staff-mfa.repository';
import { PrismaStaffRecoveryCodeRepository } from '../staff/repositories/prisma-staff-recovery-code.repository';
import { PrismaStaffSessionRepository } from '../staff/repositories/prisma-staff-session.repository';
import { StaffSessions } from '../staff/staff-sessions';
import type { Tx } from './tx';

export interface FounderBootstrapCommand {
  email: string;
  name: string | null;
  resetMfa: boolean;
}

export type FounderBootstrapResult = 'created' | 'unchanged' | 'mfa_reset';

const usage =
  'Usage: admin:bootstrap -- --email <email> --name <name> | --email <email> --reset-mfa';

export function parseFounderArgs(argv: string[]): FounderBootstrapCommand {
  const { values } = parseArgs({
    args: argv,
    options: {
      email: { type: 'string' },
      name: { type: 'string' },
      'reset-mfa': { type: 'boolean', default: false },
    },
    strict: true,
  });
  const email = values.email?.trim() ?? '';
  const name = values.name?.trim() ?? '';
  const resetMfa = values['reset-mfa'];
  if (email.length === 0) throw new Error(usage);
  if (!resetMfa && name.length === 0) throw new Error(usage);
  return { email: normalizeEmail(email), name: name.length === 0 ? null : name, resetMfa };
}

function staffDependencies() {
  return {
    members: new PrismaStaffMemberRepository(),
    mfa: new PrismaStaffMfaRepository(),
    recoveryCodes: new PrismaStaffRecoveryCodeRepository(),
    sessions: new StaffSessions(new PrismaStaffSessionRepository()),
    audit: new AuditTrail(new PrismaAuditRepository()),
  };
}

async function bootstrapFounder(
  tx: Tx,
  email: string,
  name: string,
  at: Date,
): Promise<FounderBootstrapResult> {
  const { members, audit } = staffDependencies();
  const existing = await members.findByEmail(tx, email);
  if (existing) {
    if (existing.role === 'founder' && existing.status === 'active') return 'unchanged';
    throw new Error(
      `A staff member with ${email} already exists as ${existing.role} (${existing.status})`,
    );
  }
  const founder = await members.insert(tx, {
    id: newId(),
    email,
    name,
    role: 'founder',
    createdAt: at,
  });
  await audit.record(tx, {
    actorId: null,
    actorRole: null,
    action: 'staff.bootstrapped',
    targetType: 'staff_member',
    targetId: founder.id,
    after: { role: founder.role, status: founder.status },
    requestId: null,
    at,
  });
  return 'created';
}

async function resetFounderMfa(tx: Tx, email: string, at: Date): Promise<FounderBootstrapResult> {
  const { members, mfa, recoveryCodes, sessions, audit } = staffDependencies();
  const member = await members.findByEmail(tx, email);
  if (!member) throw new Error(`No staff member with ${email}`);
  await mfa.clear(tx, member.id);
  await recoveryCodes.deleteAll(tx, member.id);
  const revokedSessions = await sessions.revokeAllFor(tx, member.id, at);
  await audit.record(tx, {
    actorId: null,
    actorRole: null,
    action: 'staff.mfa_reset_by_operator',
    targetType: 'staff_member',
    targetId: member.id,
    after: { revokedSessions },
    requestId: null,
    at,
  });
  return 'mfa_reset';
}

export function runFounderBootstrap(
  tx: Tx,
  command: FounderBootstrapCommand,
  at: Date,
): Promise<FounderBootstrapResult> {
  const email = normalizeEmail(command.email);
  if (command.resetMfa) return resetFounderMfa(tx, email, at);
  const name = command.name?.trim() ?? '';
  if (name.length === 0) throw new Error(usage);
  return bootstrapFounder(tx, email, name, at);
}
