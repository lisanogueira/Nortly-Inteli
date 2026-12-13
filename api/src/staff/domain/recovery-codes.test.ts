import { generateRecoveryCodes, recoveryCodeHash, recoveryCodeCount } from './recovery-codes';

describe('generateRecoveryCodes', () => {
  it('generates ten distinct readable codes with 40 bits each', () => {
    const codes = generateRecoveryCodes();

    expect(codes).toHaveLength(recoveryCodeCount);
    expect(new Set(codes).size).toBe(recoveryCodeCount);
    for (const code of codes) expect(code).toMatch(/^[a-z2-7]{4}-[a-z2-7]{4}$/);
  });
});

describe('recoveryCodeHash', () => {
  it('is a sha256 hex digest', () => {
    expect(recoveryCodeHash('abcd-efgh')).toMatch(/^[0-9a-f]{64}$/);
  });

  it('ignores case, spaces and the separator', () => {
    const expected = recoveryCodeHash('abcd-efgh');

    expect(recoveryCodeHash(' ABCD-EFGH ')).toBe(expected);
    expect(recoveryCodeHash('abcdefgh')).toBe(expected);
    expect(recoveryCodeHash('abcd efgh')).toBe(expected);
  });

  it('distinguishes different codes', () => {
    expect(recoveryCodeHash('abcd-efgh')).not.toBe(recoveryCodeHash('abcd-efgi'));
  });
});
