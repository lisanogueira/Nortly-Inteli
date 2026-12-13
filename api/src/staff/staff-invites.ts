import { Inject, Injectable } from '@nestjs/common';
import { AppError, ConflictError, NotFoundError, UnauthorizedError } from '../common/app-error';
import { normalizeEmail } from '../common/email';
import { hashToken, newId, newToken } from '../common/ids';
import { ENV, type Env } from '../config/env';
import { productRules } from '../config/product-rules';
import type { Tx } from '../database/tx';
import { MAILER, MailOutbox, type Mailer, type OutboxStatus } from '../mail';
import { inviteAcceptUrl, inviteMail } from './domain/invite-mail';
import {
  STAFF_INVITE_REPOSITORY,
  type StaffInviteRecord,
  type StaffInviteRepository,
} from './interfaces/staff-invite.repository';
import {
  STAFF_MEMBER_REPOSITORY,
  type StaffMemberRecord,
  type StaffMemberRepository,
  type StaffRole,
} from './interfaces/staff-member.repository';

export type InviteStatus = 'pending' | 'accepted' | 'expired' | 'revoked';
export type InviteDelivery = OutboxStatus;

export interface InviteState {
  id: string;
  email: string;
  role: StaffRole;
  status: InviteStatus;
  expiresAt: Date;
  delivery: InviteDelivery;
}

export interface InviteRequest {
  email: string;
  role: StaffRole;
  createdBy: string;
}

export interface InviteAcceptance {
  subject: string;
  email: string;
  name: string;
}

const millisecondsPerHour = 3_600_000;

export function inviteStatus(invite: StaffInviteRecord, at: Date): InviteStatus {
  if (invite.acceptedAt) return 'accepted';
  if (invite.revokedAt) return 'revoked';
  return invite.expiresAt.getTime() <= at.getTime() ? 'expired' : 'pending';
}

@Injectable()
export class StaffInvites {
  constructor(
    @Inject(STAFF_INVITE_REPOSITORY) private readonly invites: StaffInviteRepository,
    @Inject(STAFF_MEMBER_REPOSITORY) private readonly members: StaffMemberRepository,
    @Inject(MailOutbox) private readonly outbox: Pick<MailOutbox, 'enqueue' | 'statusesOf'>,
    @Inject(MAILER) private readonly mailer: Pick<Mailer, 'delivers'>,
    @Inject(ENV) private readonly env: Pick<Env, 'ADMIN_URL' | 'NODE_ENV'>,
  ) {}

  async create(tx: Tx, request: InviteRequest, at: Date): Promise<InviteState> {
    this.requireMailer();
    const email = normalizeEmail(request.email);
    await this.invites.lockEmail(tx, email);
    await this.requireNoAccess(tx, email, at);
    const { tokenHash, expiresAt, mailId } = await this.issue(tx, email, request.role, at);
    const invite = await this.invites.insert(tx, {
      id: newId(),
      email,
      role: request.role,
      tokenHash,
      createdBy: request.createdBy,
      createdAt: at,
      expiresAt,
      mailId,
    });
    return this.state(tx, invite, at);
  }

  async resend(tx: Tx, inviteId: string, at: Date): Promise<InviteState> {
    this.requireMailer();
    const invite = await this.open(tx, inviteId);
    await this.invites.lockEmail(tx, invite.email);
    if (await this.members.findByEmail(tx, invite.email)) throw memberExists();
    const { tokenHash, expiresAt, mailId } = await this.issue(tx, invite.email, invite.role, at);
    await this.invites.rotate(tx, invite.id, { tokenHash, expiresAt, mailId });
    return this.state(tx, { ...invite, tokenHash, expiresAt, mailId }, at);
  }

  async revoke(tx: Tx, inviteId: string, at: Date): Promise<InviteState> {
    const invite = await this.open(tx, inviteId);
    await this.invites.revoke(tx, invite.id, at);
    return this.state(tx, { ...invite, revokedAt: at }, at);
  }

  async requireAcceptable(tx: Tx, token: string, at: Date): Promise<StaffInviteRecord> {
    const invite = await this.invites.findByTokenHash(tx, hashToken(token));
    if (!invite || inviteStatus(invite, at) !== 'pending') throw invalidInvite();
    return invite;
  }

  async accept(
    tx: Tx,
    token: string,
    identity: InviteAcceptance,
    at: Date,
  ): Promise<StaffMemberRecord> {
    const invite = await this.requireAcceptable(tx, token, at);
    const email = normalizeEmail(identity.email);
    if (email !== invite.email) {
      throw new UnauthorizedError('invite_email_mismatch', 'Google e-mail differs from the invite');
    }
    if (await this.members.findByEmail(tx, email)) throw invalidInvite();
    if (await this.members.findByGoogleSubject(tx, identity.subject)) throw invalidInvite();
    const member = await this.members.insert(tx, {
      id: newId(),
      email,
      name: displayName(identity.name, email),
      role: invite.role,
      createdAt: at,
    });
    const bound = await this.members.bindGoogleSubject(tx, member.id, identity.subject);
    const accepted = await this.invites.markAccepted(tx, invite.id, at);
    if (!bound || !accepted) throw invalidInvite();
    return { ...member, googleSubject: identity.subject };
  }

  async list(tx: Tx, at: Date): Promise<InviteState[]> {
    const invites = await this.invites.list(tx);
    const statuses = await this.statuses(tx, invites);
    return invites.map((invite) => toState(invite, at, statuses));
  }

  private async open(tx: Tx, inviteId: string): Promise<StaffInviteRecord> {
    const invite = await this.invites.findById(tx, inviteId);
    if (!invite) throw new NotFoundError('Invite not found', 'invite_not_found');
    if (invite.acceptedAt || invite.revokedAt) {
      throw new ConflictError('invite_not_pending', 'The invite was already used or revoked');
    }
    return invite;
  }

  private async requireNoAccess(tx: Tx, email: string, at: Date): Promise<void> {
    if (await this.members.findByEmail(tx, email)) throw memberExists();
    if (await this.invites.findOpenByEmail(tx, email, at)) {
      throw new ConflictError('invite_pending', 'This e-mail already has a pending invite');
    }
  }

  private requireMailer(): void {
    if (this.env.NODE_ENV === 'production' && !this.mailer.delivers) {
      throw new AppError(503, 'mail_unavailable', 'No mail provider is configured');
    }
  }

  private async issue(tx: Tx, email: string, role: StaffRole, at: Date) {
    const token = newToken();
    const message = inviteMail({
      email,
      role,
      acceptUrl: inviteAcceptUrl(this.env.ADMIN_URL, token),
      validHours: productRules.inviteValidHours,
    });
    const mailId = await this.outbox.enqueue(tx, message);
    const expiresAt = new Date(at.getTime() + productRules.inviteValidHours * millisecondsPerHour);
    return { tokenHash: hashToken(token), expiresAt, mailId };
  }

  private async state(tx: Tx, invite: StaffInviteRecord, at: Date): Promise<InviteState> {
    return toState(invite, at, await this.statuses(tx, [invite]));
  }

  private statuses(
    tx: Tx,
    invites: readonly StaffInviteRecord[],
  ): Promise<Map<string, OutboxStatus>> {
    const ids = invites.flatMap((invite) => (invite.mailId ? [invite.mailId] : []));
    return this.outbox.statusesOf(tx, ids);
  }
}

function displayName(name: string, email: string): string {
  const trimmed = name.trim();
  return trimmed === '' ? (email.split('@')[0] ?? email) : trimmed;
}

function invalidInvite(): UnauthorizedError {
  return new UnauthorizedError('invite_invalid', 'The invite is invalid, used, expired or revoked');
}

function memberExists(): ConflictError {
  return new ConflictError('member_exists', 'This e-mail already belongs to a team member');
}

function toState(
  invite: StaffInviteRecord,
  at: Date,
  statuses: Map<string, OutboxStatus>,
): InviteState {
  return {
    id: invite.id,
    email: invite.email,
    role: invite.role,
    status: inviteStatus(invite, at),
    expiresAt: invite.expiresAt,
    delivery: (invite.mailId ? statuses.get(invite.mailId) : undefined) ?? 'pending',
  };
}
