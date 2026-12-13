import { Inject, Injectable } from '@nestjs/common';
import { AppError, ConflictError, NotFoundError, UnprocessableError } from '../common/app-error';
import type { Tx } from '../database/tx';
import {
  STAFF_MEMBER_REPOSITORY,
  type StaffMemberRecord,
  type StaffMemberRepository,
  type StaffRole,
  type StaffStatus,
} from './interfaces/staff-member.repository';
import { STAFF_MFA_REPOSITORY, type StaffMfaRepository } from './interfaces/staff-mfa.repository';
import {
  STAFF_RECOVERY_CODE_REPOSITORY,
  type StaffRecoveryCodeRepository,
} from './interfaces/staff-recovery-code.repository';
import {
  STAFF_SESSION_REPOSITORY,
  type StaffSessionRepository,
} from './interfaces/staff-session.repository';
import { StaffSessions } from './staff-sessions';

export interface MemberState {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  status: StaffStatus;
  mfaEnrolled: boolean;
  lastActiveAt: Date | null;
  version: number;
}

export interface MemberCommand {
  memberId: string;
  actorId: string;
  expectedVersion: number;
}

export interface RoleChangeCommand extends MemberCommand {
  role: StaffRole;
}

export interface MemberChangeOutcome {
  before: MemberState;
  after: MemberState;
}

function memberNotFound(): NotFoundError {
  return new NotFoundError('Member not found', 'member_not_found');
}

@Injectable()
export class StaffDirectory {
  constructor(
    @Inject(STAFF_MEMBER_REPOSITORY) private readonly members: StaffMemberRepository,
    @Inject(STAFF_MFA_REPOSITORY) private readonly mfa: StaffMfaRepository,
    @Inject(STAFF_SESSION_REPOSITORY) private readonly sessionRows: StaffSessionRepository,
    @Inject(STAFF_RECOVERY_CODE_REPOSITORY)
    private readonly recoveryCodes: StaffRecoveryCodeRepository,
    @Inject(StaffSessions) private readonly sessions: StaffSessions,
  ) {}

  async list(tx: Tx): Promise<MemberState[]> {
    const members = await this.members.list(tx);
    const activity = await this.sessionRows.lastActivityOf(
      tx,
      members.map((member) => member.id),
    );
    const states: MemberState[] = [];
    for (const member of members) states.push(await this.state(tx, member, activity));
    return states;
  }

  async get(tx: Tx, memberId: string): Promise<MemberState> {
    const member = await this.members.findById(tx, memberId);
    if (!member) throw memberNotFound();
    return this.describe(tx, member);
  }

  async changeRole(tx: Tx, command: RoleChangeCommand): Promise<MemberChangeOutcome> {
    this.refuseSelf(command);
    await this.members.lockFounders(tx);
    const member = await this.loadActive(tx, command);
    if (member.role === command.role) {
      throw new UnprocessableError('role_unchanged', 'The member already has this role');
    }
    if (member.role === 'founder') await this.requireAnotherFounder(tx);
    const before = await this.describe(tx, member);
    await this.apply(tx, member, { role: command.role });
    return this.outcome(tx, before);
  }

  async revoke(tx: Tx, command: MemberCommand, at: Date): Promise<MemberChangeOutcome> {
    this.refuseSelf(command);
    await this.members.lockFounders(tx);
    const member = await this.loadActive(tx, command);
    if (member.role === 'founder') await this.requireAnotherFounder(tx);
    const before = await this.describe(tx, member);
    await this.apply(tx, member, { revokedAt: at });
    await this.sessions.revokeAllFor(tx, member.id, at);
    return this.outcome(tx, before);
  }

  async resetMfa(tx: Tx, command: MemberCommand, at: Date): Promise<MemberChangeOutcome> {
    if (command.memberId === command.actorId) {
      throw new UnprocessableError('self_reset', 'You cannot reset your own second factor');
    }
    const member = await this.loadActive(tx, command);
    const before = await this.describe(tx, member);
    await this.apply(tx, member, {});
    await this.mfa.clear(tx, member.id);
    await this.recoveryCodes.deleteAll(tx, member.id);
    await this.sessions.revokeAllFor(tx, member.id, at);
    return this.outcome(tx, before);
  }

  private refuseSelf(command: MemberCommand): void {
    if (command.memberId === command.actorId) {
      throw new UnprocessableError('self_change', 'You cannot change your own role or access');
    }
  }

  private async loadActive(tx: Tx, command: MemberCommand): Promise<StaffMemberRecord> {
    const member = await this.members.findById(tx, command.memberId);
    if (!member) throw memberNotFound();
    if (member.version !== command.expectedVersion) throw this.stale(member);
    if (member.status !== 'active') {
      throw new ConflictError('member_revoked', 'The member access was already revoked');
    }
    return member;
  }

  private async requireAnotherFounder(tx: Tx): Promise<void> {
    if ((await this.members.countActiveFounders(tx)) <= 1) {
      throw new ConflictError('last_founder', 'The last active founder cannot be changed');
    }
  }

  private async apply(
    tx: Tx,
    member: StaffMemberRecord,
    change: { role?: StaffRole; revokedAt?: Date },
  ): Promise<void> {
    const changed = await this.members.changeIfVersion(tx, {
      id: member.id,
      expectedVersion: member.version,
      ...change,
    });
    if (!changed) throw this.stale((await this.members.findById(tx, member.id)) ?? member);
  }

  private async outcome(tx: Tx, before: MemberState): Promise<MemberChangeOutcome> {
    const after = await this.members.findById(tx, before.id);
    if (!after) throw memberNotFound();
    return { before, after: await this.describe(tx, after) };
  }

  private stale(member: StaffMemberRecord): AppError {
    return new AppError(409, 'stale_version', 'The member changed since it was loaded', {
      currentVersion: member.version,
      status: member.status,
    });
  }

  private async describe(tx: Tx, member: StaffMemberRecord): Promise<MemberState> {
    const activity = await this.sessionRows.lastActivityOf(tx, [member.id]);
    return this.state(tx, member, activity);
  }

  private async state(
    tx: Tx,
    member: StaffMemberRecord,
    activity: ReadonlyMap<string, Date>,
  ): Promise<MemberState> {
    const factor = await this.mfa.findByMember(tx, member.id);
    return {
      id: member.id,
      name: member.name,
      email: member.email,
      role: member.role,
      status: member.status,
      mfaEnrolled: factor?.enrolledAt != null,
      lastActiveAt: activity.get(member.id) ?? null,
      version: member.version,
    };
  }
}
