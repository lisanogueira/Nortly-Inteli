import { staffKit } from '../../../test/staff-setup';
import { StartMfaEnrollmentUseCase } from './start-mfa-enrollment.use-case';

function setup() {
  const kit = staffKit();
  const useCase = new StartMfaEnrollmentUseCase(
    kit.database,
    kit.staffSessions,
    kit.mfa,
    kit.cipher,
    kit.clock,
  );
  return { ...kit, useCase };
}

function secretOf(uri: string): string {
  return new URL(uri).searchParams.get('secret') ?? '';
}

it('stores an encrypted pending secret and returns its otpauth URI', async () => {
  const { useCase, addMember, openSession, mfa, cipher } = setup();
  const member = await addMember('reviewer');
  const issued = await openSession(member.id, { stage: 'mfa_pending' });

  const { otpauthUri } = await useCase.execute(issued.token);

  expect(otpauthUri).toMatch(/^otpauth:\/\/totp\//);
  expect(otpauthUri).toContain(encodeURIComponent(member.email));
  const factor = mfa.factors.get(member.id);
  expect(factor).toMatchObject({ secret: null, enrolledAt: null });
  expect(factor?.pendingSecret).not.toContain(secretOf(otpauthUri));
  expect(cipher.decrypt(factor?.pendingSecret ?? '')).toBe(secretOf(otpauthUri));
});

it('replaces the pending secret when called again', async () => {
  const { useCase, addMember, openSession, mfa, cipher } = setup();
  const member = await addMember('reviewer');
  const issued = await openSession(member.id, { stage: 'mfa_pending' });

  await useCase.execute(issued.token);
  const second = await useCase.execute(issued.token);

  expect(cipher.decrypt(mfa.factors.get(member.id)?.pendingSecret ?? '')).toBe(
    secretOf(second.otpauthUri),
  );
});

it('refuses a member who already has a confirmed factor', async () => {
  const { useCase, addMember, openSession, mfa, clock } = setup();
  const member = await addMember('reviewer');
  mfa.enroll(member.id, clock.now());
  const issued = await openSession(member.id, { stage: 'mfa_pending' });

  await expect(useCase.execute(issued.token)).rejects.toMatchObject({
    status: 409,
    code: 'mfa_already_enrolled',
  });
});

it('refuses an active or missing session', async () => {
  const { useCase, addMember, openSession } = setup();
  const member = await addMember('founder');
  const issued = await openSession(member.id);

  await expect(useCase.execute(issued.token)).rejects.toMatchObject({ code: 'forbidden' });
  await expect(useCase.execute(undefined)).rejects.toMatchObject({
    code: 'admin_session_expired',
  });
});
