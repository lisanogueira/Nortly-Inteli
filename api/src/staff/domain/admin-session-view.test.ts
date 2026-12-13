import { adminSessionView, type AdminSessionSource } from './admin-session-view';

const lastActivityAt = new Date('2026-10-24T15:00:00Z');

function source(overrides: Partial<AdminSessionSource> = {}): AdminSessionSource {
  return {
    session: {
      stage: 'active',
      lastActivityAt,
      absoluteExpiresAt: new Date('2026-10-24T23:00:00Z'),
      mfaVerifiedAt: new Date('2026-10-24T14:55:00Z'),
    },
    member: { id: 'm1', name: 'Fundadora', email: 'f@nortly.dev', role: 'reviewer' },
    mfaEnrolled: true,
    csrfToken: 'csrf-1',
    ...overrides,
  };
}

it('describes an active session with the role, capabilities and expirations', () => {
  expect(adminSessionView(source())).toEqual({
    stage: 'active',
    member: { id: 'm1', name: 'Fundadora', email: 'f@nortly.dev', role: 'reviewer' },
    capabilities: [
      'overview.read',
      'mentorship.decide',
      'trail-proposal.decide',
      'case.decide',
      'case.suspend',
    ],
    csrfToken: 'csrf-1',
    idleExpiresAt: '2026-10-24T15:30:00.000Z',
    absoluteExpiresAt: '2026-10-24T23:00:00.000Z',
    recentMfaUntil: '2026-10-24T15:05:00.000Z',
  });
});

it('hides the role and capabilities while the second factor is pending', () => {
  const pending = source({
    session: { ...source().session, stage: 'mfa_pending', mfaVerifiedAt: null },
  });

  expect(adminSessionView(pending)).toMatchObject({
    stage: 'mfa_challenge',
    member: { id: 'm1', role: null },
    capabilities: [],
    recentMfaUntil: null,
  });
});

it('asks for enrollment when the member has no confirmed factor', () => {
  const pending = source({
    session: { ...source().session, stage: 'mfa_pending', mfaVerifiedAt: null },
    mfaEnrolled: false,
  });

  expect(adminSessionView(pending).stage).toBe('mfa_enrollment');
});
