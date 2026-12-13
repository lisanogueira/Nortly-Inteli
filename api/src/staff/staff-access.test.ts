import { adminOrigin, staffKit } from '../../test/staff-setup';
import type { StaffCapability, StaffRole } from '../common/staff-principal';
import { staffRequirement, type StaffRouteOptions } from '../common/staff.decorator';
import type { StaffAccessRequest } from './staff-access';

const minute = 60_000;

async function signedIn(role: StaffRole = 'founder', stage: 'mfa_pending' | 'active' = 'active') {
  const kit = staffKit();
  const member = await kit.addMember(role);
  const issued = await kit.openSession(member.id, { stage });
  return { kit, member, issued };
}

function request(
  token: string | undefined,
  capability: StaffCapability | null = 'overview.read',
  options: StaffRouteOptions = {},
  overrides: Partial<StaffAccessRequest> = {},
): StaffAccessRequest {
  return {
    token,
    method: 'GET',
    origin: undefined,
    csrfToken: undefined,
    humanActivity: false,
    requirement: staffRequirement(capability, options),
    ...overrides,
  };
}

describe('session', () => {
  it('refuses a missing, unknown or expired session', async () => {
    const { kit, issued } = await signedIn();
    const expired = { status: 401, code: 'admin_session_expired' };
    await expect(kit.staffAccess.authorize(request(undefined))).rejects.toMatchObject(expired);
    await expect(kit.staffAccess.authorize(request('unknown'))).rejects.toMatchObject(expired);
    kit.clock.advance(30 * minute);
    await expect(kit.staffAccess.authorize(request(issued.token))).rejects.toMatchObject(expired);
  });

  it('returns the principal of an active session', async () => {
    const { kit, member, issued } = await signedIn('reviewer');
    await expect(kit.staffAccess.authorize(request(issued.token))).resolves.toEqual({
      memberId: member.id,
      role: 'reviewer',
      sessionId: issued.session.id,
      stage: 'active',
    });
  });
});

describe('stage', () => {
  it('requires the second factor on operational routes', async () => {
    const { kit, issued } = await signedIn('founder', 'mfa_pending');
    await expect(kit.staffAccess.authorize(request(issued.token))).rejects.toMatchObject({
      status: 403,
      code: 'mfa_required',
    });
    await expect(
      kit.staffAccess.authorize(request(issued.token, 'overview.read', { stage: 'any' })),
    ).rejects.toMatchObject({ code: 'mfa_required' });
  });

  it('lets a pending session reach mfa_pending and any-stage routes', async () => {
    const { kit, issued } = await signedIn('founder', 'mfa_pending');
    for (const stage of ['mfa_pending', 'any'] as const) {
      await expect(
        kit.staffAccess.authorize(request(issued.token, null, { stage })),
      ).resolves.toMatchObject({ stage: 'mfa_pending' });
    }
  });

  it('closes mfa_pending routes to an active session', async () => {
    const { kit, issued } = await signedIn();
    await expect(
      kit.staffAccess.authorize(request(issued.token, null, { stage: 'mfa_pending' })),
    ).rejects.toMatchObject({ status: 403, code: 'forbidden' });
    await expect(
      kit.staffAccess.authorize(request(issued.token, null, { stage: 'any' })),
    ).resolves.toMatchObject({ stage: 'active' });
  });
});

describe('capabilities', () => {
  it('refuses a founder capability to a reviewer', async () => {
    const { kit, issued } = await signedIn('reviewer');
    await expect(
      kit.staffAccess.authorize(request(issued.token, 'catalog.edit')),
    ).rejects.toMatchObject({ status: 403, code: 'forbidden' });
  });

  it('grants a founder capability to a founder', async () => {
    const { kit, issued } = await signedIn('founder');
    await expect(
      kit.staffAccess.authorize(request(issued.token, 'catalog.edit')),
    ).resolves.toMatchObject({ role: 'founder' });
  });
});

describe('write protection', () => {
  function mutation(token: string, overrides: Partial<StaffAccessRequest>) {
    return request(token, 'overview.read', {}, { method: 'POST', ...overrides });
  }

  it('requires an allowed Origin and the session csrf token on mutations', async () => {
    const { kit, issued } = await signedIn();
    const csrfToken = issued.csrfToken;
    await expect(
      kit.staffAccess.authorize(mutation(issued.token, { csrfToken })),
    ).rejects.toMatchObject({ status: 403, code: 'origin_not_allowed' });
    await expect(
      kit.staffAccess.authorize(mutation(issued.token, { origin: 'https://evil.dev', csrfToken })),
    ).rejects.toMatchObject({ code: 'origin_not_allowed' });
    await expect(
      kit.staffAccess.authorize(mutation(issued.token, { origin: adminOrigin })),
    ).rejects.toMatchObject({ status: 403, code: 'csrf_invalid' });
    await expect(
      kit.staffAccess.authorize(
        mutation(issued.token, { origin: adminOrigin, csrfToken: issued.token }),
      ),
    ).rejects.toMatchObject({ code: 'csrf_invalid' });
    await expect(
      kit.staffAccess.authorize(mutation(issued.token, { origin: adminOrigin, csrfToken })),
    ).resolves.toMatchObject({ stage: 'active' });
  });

  it('does not check Origin or csrf on reads', async () => {
    const { kit, issued } = await signedIn();
    for (const method of ['GET', 'head', 'OPTIONS']) {
      await expect(
        kit.staffAccess.authorize(request(issued.token, 'overview.read', {}, { method })),
      ).resolves.toMatchObject({ stage: 'active' });
    }
  });
});

describe('recent second factor', () => {
  it('requires a second factor verified in the last 10 minutes', async () => {
    const { kit, member } = await signedIn();
    const stale = await kit.openSession(member.id, {
      mfaVerifiedAt: new Date(kit.clock.now().getTime() - 10 * minute),
    });
    const fresh = await kit.openSession(member.id, {
      mfaVerifiedAt: new Date(kit.clock.now().getTime() - 9 * minute),
    });
    const never = await kit.openSession(member.id, { mfaVerifiedAt: null });
    const critical = (token: string) => request(token, 'account.destroy', { recentMfa: true });
    for (const issued of [stale, never]) {
      await expect(kit.staffAccess.authorize(critical(issued.token))).rejects.toMatchObject({
        status: 403,
        code: 'recent_mfa_required',
      });
    }
    await expect(kit.staffAccess.authorize(critical(fresh.token))).resolves.toMatchObject({
      sessionId: fresh.session.id,
    });
  });
});

describe('activity', () => {
  it('touches only on mutations or declared human activity', async () => {
    const { kit, issued } = await signedIn();
    kit.clock.advance(5 * minute);
    await kit.staffAccess.authorize(request(issued.token));
    expect(kit.sessions.activityWrites).toBe(0);
    await kit.staffAccess.authorize(
      request(issued.token, 'overview.read', {}, { humanActivity: true }),
    );
    expect(kit.sessions.get(issued.session.id)?.lastActivityAt).toEqual(kit.clock.now());
    kit.clock.advance(5 * minute);
    await kit.staffAccess.authorize(
      request(
        issued.token,
        'overview.read',
        {},
        {
          method: 'POST',
          origin: adminOrigin,
          csrfToken: issued.csrfToken,
        },
      ),
    );
    expect(kit.sessions.get(issued.session.id)?.lastActivityAt).toEqual(kit.clock.now());
    expect(kit.sessions.activityWrites).toBe(2);
  });

  it('does not touch when authorization fails', async () => {
    const { kit, issued } = await signedIn('reviewer');
    kit.clock.advance(5 * minute);
    await expect(
      kit.staffAccess.authorize(request(issued.token, 'catalog.edit', {}, { humanActivity: true })),
    ).rejects.toMatchObject({ code: 'forbidden' });
    expect(kit.sessions.activityWrites).toBe(0);
  });
});
