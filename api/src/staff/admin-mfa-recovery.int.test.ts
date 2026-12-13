import { createTestApp, type TestApp } from '../../test/app';
import {
  createStaffMember,
  enrollStaffTotp,
  minutesBefore,
  seedStaffRecoveryCodes,
  staffAgentFor,
  staffAuditActions,
  staffSessionRow,
  totpFor,
} from '../../test/staff';
import { DatabaseService } from '../database/database.service';
import { recoveryCodeHash } from './domain/recovery-codes';
import {
  adminSessionResponseSchema,
  mfaEnrollmentConfirmationSchema,
  mfaEnrollmentResponseSchema,
  recoveryCodesResponseSchema,
} from './dtos/mfa.dto';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
});

afterEach(async () => {
  await testApp.close();
});

const codes = ['aaaa-bbbb', 'cccc-dddd'];

async function enrolledFounder() {
  const member = await createStaffMember(testApp, 'founder');
  await enrollStaffTotp(testApp, member.id);
  await seedStaffRecoveryCodes(testApp, member.id, codes);
  return member;
}

function factorState(memberId: string) {
  return testApp.app.get(DatabaseService).transaction(async (tx) => ({
    mfa: await tx.staffMfa.findUnique({ where: { memberId } }),
    codes: await tx.staffRecoveryCode.findMany({ where: { memberId } }),
  }));
}

describe('POST /admin/auth/mfa/recovery', () => {
  it('drops the factor, revokes other sessions and asks for a new enrollment', async () => {
    const member = await enrolledFounder();
    const active = await staffAgentFor(testApp, member);
    const pending = await staffAgentFor(testApp, member, { stage: 'mfa_pending' });

    const res = await pending
      .mutate('post', '/admin/auth/mfa/recovery')
      .send({ recoveryCode: codes[0] })
      .expect(200);

    expect(adminSessionResponseSchema.parse(res.body).session).toMatchObject({
      stage: 'mfa_enrollment',
      capabilities: [],
    });
    const after = await factorState(member.id);
    expect(after.mfa).toMatchObject({ secret: null, enrolledAt: null });
    expect(after.codes).toEqual([]);
    expect(await staffAuditActions(testApp, member.id)).toContain('staff.mfa_recovered');
    const other = await active.agent.get('/admin/auth/session').expect(401);
    expect(other.body).toMatchObject({ code: 'admin_session_expired' });
    const current = await pending.agent.get('/admin/auth/session').expect(200);
    expect(current.body).toMatchObject({ stage: 'mfa_enrollment' });
  });

  it('does not accept a used code again after the new enrollment', async () => {
    const member = await enrolledFounder();
    const pending = await staffAgentFor(testApp, member, { stage: 'mfa_pending' });
    await pending
      .mutate('post', '/admin/auth/mfa/recovery')
      .send({ recoveryCode: codes[0] })
      .expect(200);
    const started = await pending.mutate('post', '/admin/auth/mfa/enrollment').expect(200);
    const secret =
      new URL(mfaEnrollmentResponseSchema.parse(started.body).otpauthUri).searchParams.get(
        'secret',
      ) ?? '';
    const confirmed = await pending
      .mutate('post', '/admin/auth/mfa/enrollment/confirm')
      .send({ code: totpFor(secret) })
      .expect(200);
    mfaEnrollmentConfirmationSchema.parse(confirmed.body);
    const next = await staffAgentFor(testApp, member, { stage: 'mfa_pending' });

    const res = await next
      .mutate('post', '/admin/auth/mfa/recovery')
      .send({ recoveryCode: codes[0] })
      .expect(422);

    expect(res.body).toMatchObject({ code: 'mfa_invalid_code' });
  });

  it('counts a wrong code as a failure', async () => {
    const member = await enrolledFounder();
    const pending = await staffAgentFor(testApp, member, { stage: 'mfa_pending' });

    const res = await pending
      .mutate('post', '/admin/auth/mfa/recovery')
      .send({ recoveryCode: 'zzzz-zzzz' })
      .expect(422);

    expect(res.body).toMatchObject({ code: 'mfa_invalid_code' });
    expect((await staffSessionRow(testApp, pending.sessionId)).mfaFailures).toBe(1);
    expect((await factorState(member.id)).codes).toHaveLength(2);
  });
});

describe('POST /admin/auth/recovery-codes', () => {
  it('issues ten new codes and invalidates the previous ones', async () => {
    const member = await enrolledFounder();
    const active = await staffAgentFor(testApp, member);

    const res = await active.mutate('post', '/admin/auth/recovery-codes').expect(200);

    const { recoveryCodes } = recoveryCodesResponseSchema.parse(res.body);
    const stored = (await factorState(member.id)).codes.map((row) => row.codeHash).sort();
    expect(stored).toEqual(recoveryCodes.map(recoveryCodeHash).sort());
    expect(stored).not.toContain(recoveryCodeHash(codes[0] ?? ''));
    expect(await staffAuditActions(testApp, member.id)).toContain(
      'staff.recovery_codes_regenerated',
    );
  });

  it('requires a recent second factor', async () => {
    const member = await enrolledFounder();
    const active = await staffAgentFor(testApp, member, { mfaVerifiedAt: minutesBefore(11) });

    const res = await active.mutate('post', '/admin/auth/recovery-codes').expect(403);

    expect(res.body).toMatchObject({ code: 'recent_mfa_required' });
    expect((await factorState(member.id)).codes).toHaveLength(2);
  });
});
