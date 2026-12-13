import { createHash } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { hashToken, newId, newToken } from '../common/ids';
import type { Tx } from '../database/tx';
import { absoluteExpiresAt, activityTouchDue, sessionExpiry } from './domain/session-expiry';
import {
  STAFF_SESSION_REPOSITORY,
  type StaffSessionMfaState,
  type StaffSessionRecord,
  type StaffSessionRepository,
  type StaffSessionStage,
  type StaffSessionWithMember,
} from './interfaces/staff-session.repository';

export interface OpenStaffSession {
  memberId: string;
  at: Date;
  stage?: StaffSessionStage;
}

export interface StaffSessionTokens {
  token: string;
  csrfToken: string;
}

export interface IssuedStaffSession extends StaffSessionTokens {
  session: StaffSessionRecord;
}

export interface RevokeAllOptions {
  except?: string;
}

export function csrfTokenFor(sessionToken: string): string {
  return createHash('sha256').update(`csrf:${sessionToken}`).digest('base64url');
}

function issueTokens(): StaffSessionTokens {
  const token = newToken();
  return { token, csrfToken: csrfTokenFor(token) };
}

@Injectable()
export class StaffSessions {
  constructor(
    @Inject(STAFF_SESSION_REPOSITORY) private readonly sessions: StaffSessionRepository,
  ) {}

  async open(tx: Tx, input: OpenStaffSession): Promise<IssuedStaffSession> {
    const tokens = issueTokens();
    const session: StaffSessionRecord = {
      id: newId(),
      memberId: input.memberId,
      tokenHash: hashToken(tokens.token),
      csrfTokenHash: hashToken(tokens.csrfToken),
      stage: input.stage ?? 'mfa_pending',
      mfaFailures: 0,
      mfaVerifiedAt: null,
      lastActivityAt: input.at,
      absoluteExpiresAt: absoluteExpiresAt(input.at),
      createdAt: input.at,
      revokedAt: null,
    };
    await this.sessions.insert(tx, session);
    return { ...tokens, session };
  }

  async findActive(tx: Tx, token: string, at: Date): Promise<StaffSessionWithMember | null> {
    if (token.length === 0) return null;
    const found = await this.sessions.findByTokenHash(tx, hashToken(token));
    if (!found) return null;
    return sessionExpiry(found.session, found.member, at) === null ? found : null;
  }

  findByToken(tx: Tx, token: string): Promise<StaffSessionWithMember | null> {
    if (token.length === 0) return Promise.resolve(null);
    return this.sessions.findByTokenHash(tx, hashToken(token));
  }

  async touch(tx: Tx, session: StaffSessionRecord, at: Date): Promise<boolean> {
    if (!activityTouchDue(session.lastActivityAt, at)) return false;
    await this.sessions.updateActivity(tx, session.id, at);
    return true;
  }

  async rotate(tx: Tx, sessionId: string): Promise<StaffSessionTokens> {
    const tokens = issueTokens();
    await this.sessions.replaceTokens(
      tx,
      sessionId,
      hashToken(tokens.token),
      hashToken(tokens.csrfToken),
    );
    return tokens;
  }

  csrfMatches(session: StaffSessionRecord, csrfToken: string | undefined): boolean {
    if (csrfToken === undefined || csrfToken.length === 0) return false;
    return hashToken(csrfToken) === session.csrfTokenHash;
  }

  setMfaState(tx: Tx, sessionId: string, state: StaffSessionMfaState): Promise<void> {
    return this.sessions.setMfaState(tx, sessionId, state);
  }

  recordMfaFailure(tx: Tx, sessionId: string): Promise<number> {
    return this.sessions.recordMfaFailure(tx, sessionId);
  }

  revoke(tx: Tx, sessionId: string, at: Date): Promise<void> {
    return this.sessions.revoke(tx, sessionId, at);
  }

  revokeAllFor(
    tx: Tx,
    memberId: string,
    at: Date,
    options: RevokeAllOptions = {},
  ): Promise<number> {
    return this.sessions.revokeAllFor(tx, memberId, at, options.except ?? null);
  }
}
