import {
  inviteCreateBodySchema,
  memberReasonBodySchema,
  memberRoleBodySchema,
} from './admin-team.dto';

describe('inviteCreateBodySchema', () => {
  it('accepts an e-mail and a known role', () => {
    expect(
      inviteCreateBodySchema.safeParse({ email: ' nova@nortly.dev ', role: 'founder' }).success,
    ).toBe(true);
  });

  it('rejects a malformed e-mail and an unknown role', () => {
    expect(inviteCreateBodySchema.safeParse({ email: 'nova', role: 'founder' }).success).toBe(
      false,
    );
    expect(inviteCreateBodySchema.safeParse({ email: 'a@b.dev', role: 'admin' }).success).toBe(
      false,
    );
  });
});

describe('member bodies', () => {
  it('needs a role and a version for the role change', () => {
    expect(memberRoleBodySchema.safeParse({ role: 'reviewer', version: 1 }).success).toBe(true);
    expect(memberRoleBodySchema.safeParse({ role: 'reviewer' }).success).toBe(false);
  });

  it('needs a reason of 8 to 500 characters and a version for revoke and reset', () => {
    expect(memberReasonBodySchema.safeParse({ reason: 'curto', version: 1 }).success).toBe(false);
    expect(
      memberReasonBodySchema.safeParse({ reason: 'motivo suficiente', version: 1 }).success,
    ).toBe(true);
  });
});
