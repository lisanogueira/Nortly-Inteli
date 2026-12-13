import { Inject, Injectable } from '@nestjs/common';
import { ForbiddenError, UnauthorizedError } from '../common/app-error';
import { CLOCK, type Clock } from '../common/clock';
import type { StaffPrincipal } from '../common/staff-principal';
import type { StaffRequirement } from '../common/staff.decorator';
import { ENV, type Env } from '../config/env';
import { DatabaseService } from '../database/database.service';
import { hasCapability } from './domain/capabilities';
import { hasRecentMfa } from './domain/session-expiry';
import type { StaffSessionRecord } from './interfaces/staff-session.repository';
import { StaffSessions } from './staff-sessions';

const readMethods = new Set(['GET', 'HEAD', 'OPTIONS']);

export interface StaffAccessRequest {
  token: string | undefined;
  method: string;
  origin: string | undefined;
  csrfToken: string | undefined;
  humanActivity: boolean;
  requirement: StaffRequirement;
}

function checkStage(session: StaffSessionRecord, requirement: StaffRequirement): void {
  const needsActive = requirement.stage === 'active' || requirement.capability !== null;
  if (needsActive && session.stage !== 'active') {
    throw new ForbiddenError('mfa_required', 'Second factor required');
  }
  if (requirement.stage === 'mfa_pending' && session.stage !== 'mfa_pending') {
    throw new ForbiddenError('forbidden', 'Second factor already verified');
  }
}

@Injectable()
export class StaffAccess {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(StaffSessions) private readonly sessions: StaffSessions,
    @Inject(ENV) private readonly env: Pick<Env, 'ADMIN_ORIGINS'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  authorize(request: StaffAccessRequest): Promise<StaffPrincipal> {
    const at = this.clock.now();
    return this.database.transaction(async (tx) => {
      const token = request.token ?? '';
      const found = await this.sessions.findActive(tx, token, at);
      if (!found) throw new UnauthorizedError('admin_session_expired', 'Admin session expired');
      const { session, member } = found;
      checkStage(session, request.requirement);
      const mutation = !readMethods.has(request.method.toUpperCase());
      if (mutation) this.checkWriteProtection(session, request);
      const { capability, recentMfa } = request.requirement;
      if (capability !== null && !hasCapability(member.role, capability)) {
        throw new ForbiddenError('forbidden', 'Capability not granted to this role');
      }
      if (recentMfa && !hasRecentMfa(session.mfaVerifiedAt, at)) {
        throw new ForbiddenError('recent_mfa_required', 'Recent second factor required');
      }
      if (mutation || request.humanActivity) await this.sessions.touch(tx, session, at);
      return {
        memberId: member.id,
        role: member.role,
        sessionId: session.id,
        stage: session.stage,
      };
    });
  }

  private checkWriteProtection(session: StaffSessionRecord, request: StaffAccessRequest): void {
    if (request.origin === undefined || !this.env.ADMIN_ORIGINS.includes(request.origin)) {
      throw new ForbiddenError('origin_not_allowed', 'Origin not allowed');
    }
    if (!this.sessions.csrfMatches(session, request.csrfToken)) {
      throw new ForbiddenError('csrf_invalid', 'Invalid CSRF token');
    }
  }
}
