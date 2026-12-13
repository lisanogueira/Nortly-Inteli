import { createTestApp, type TestApp } from '../../test/app';
import {
  createStaffMember,
  enrollStaffTotp,
  seedStaffRecoveryCodes,
  staffAgentFor,
} from '../../test/staff';
import { DatabaseService } from './database.service';
import { runFounderBootstrap, type FounderBootstrapCommand } from './seed-staff';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
});

afterEach(async () => {
  await testApp.close();
});

function run(command: FounderBootstrapCommand) {
  return testApp.app
    .get(DatabaseService)
    .transaction((tx) => runFounderBootstrap(tx, command, new Date()));
}

function snapshot() {
  return testApp.app.get(DatabaseService).transaction(async (tx) => ({
    members: await tx.staffMember.findMany(),
    events: await tx.auditEvent.findMany({ orderBy: { at: 'asc' } }),
  }));
}

const founder = { email: ' Founder@Nortly.dev ', name: 'Fundadora', resetMfa: false };

describe('bootstrap', () => {
  it('creates an active founder and records the event without an actor', async () => {
    expect(await run(founder)).toBe('created');

    const { members, events } = await snapshot();
    expect(members).toEqual([
      expect.objectContaining({
        email: 'founder@nortly.dev',
        name: 'Fundadora',
        role: 'founder',
        status: 'active',
      }),
    ]);
    expect(events).toEqual([
      expect.objectContaining({
        action: 'staff.bootstrapped',
        actorId: null,
        actorRole: null,
        targetType: 'staff_member',
        targetId: members[0]?.id,
      }),
    ]);
  });

  it('changes nothing when run again with the same e-mail', async () => {
    await run(founder);
    const before = await snapshot();

    expect(await run({ ...founder, name: 'Outro nome' })).toBe('unchanged');

    expect(await snapshot()).toEqual(before);
  });

  it('refuses to promote an existing reviewer', async () => {
    await createStaffMember(testApp, 'reviewer', { email: 'founder@nortly.dev' });

    await expect(run(founder)).rejects.toThrow(/already exists as reviewer/);
    expect((await snapshot()).members[0]?.role).toBe('reviewer');
  });
});

describe('--reset-mfa', () => {
  it('drops the factor and codes, revokes sessions and records the event', async () => {
    const member = await createStaffMember(testApp, 'founder', { email: 'founder@nortly.dev' });
    await enrollStaffTotp(testApp, member.id);
    await seedStaffRecoveryCodes(testApp, member.id, ['aaaa-bbbb']);
    const staff = await staffAgentFor(testApp, member);

    const outcome = await run({ email: 'founder@nortly.dev', name: null, resetMfa: true });

    expect(outcome).toBe('mfa_reset');
    const state = await testApp.app.get(DatabaseService).transaction(async (tx) => ({
      mfa: await tx.staffMfa.findUnique({ where: { memberId: member.id } }),
      codes: await tx.staffRecoveryCode.count({ where: { memberId: member.id } }),
    }));
    expect(state.mfa).toMatchObject({ secret: null, enrolledAt: null, pendingSecret: null });
    expect(state.codes).toBe(0);
    await staff.agent.get('/admin/auth/session').expect(401);
    expect((await snapshot()).events).toEqual([
      expect.objectContaining({
        action: 'staff.mfa_reset_by_operator',
        actorId: null,
        targetId: member.id,
      }),
    ]);
  });

  it('fails for an unknown e-mail', async () => {
    await expect(run({ email: 'nobody@nortly.dev', name: null, resetMfa: true })).rejects.toThrow(
      /No staff member/,
    );
  });
});
