import {
  base32Decode,
  base32Encode,
  generateSecret,
  otpauthUri,
  totpCode,
  totpStep,
  verifyTotp,
} from './totp';

const rfcSecret = base32Encode(Buffer.from('12345678901234567890', 'ascii'));

function at(seconds: number): Date {
  return new Date(seconds * 1000);
}

describe('totpCode', () => {
  it.each([
    [59, '94287082'],
    [1111111109, '07081804'],
    [1111111111, '14050471'],
    [1234567890, '89005924'],
    [2000000000, '69279037'],
    [20000000000, '65353130'],
  ])('matches the RFC 6238 SHA1 vector at %i seconds', (seconds, expected) => {
    expect(totpCode(rfcSecret, at(seconds), 8)).toBe(expected);
  });

  it('defaults to six digits, the last six of the eight-digit code', () => {
    expect(totpCode(rfcSecret, at(59))).toBe('287082');
    expect(totpCode(rfcSecret, at(1111111109))).toBe('081804');
  });
});

describe('verifyTotp', () => {
  const now = at(1111111111);
  const step = totpStep(now);

  it('accepts the current code and returns its step', () => {
    expect(verifyTotp(rfcSecret, totpCode(rfcSecret, now), now, null)).toBe(step);
  });

  it('accepts codes one step before or after', () => {
    expect(verifyTotp(rfcSecret, totpCode(rfcSecret, at(1111111111 - 30)), now, null)).toBe(
      step - 1,
    );
    expect(verifyTotp(rfcSecret, totpCode(rfcSecret, at(1111111111 + 30)), now, null)).toBe(
      step + 1,
    );
  });

  it('refuses codes two steps away', () => {
    expect(verifyTotp(rfcSecret, totpCode(rfcSecret, at(1111111111 - 60)), now, null)).toBeNull();
    expect(verifyTotp(rfcSecret, totpCode(rfcSecret, at(1111111111 + 60)), now, null)).toBeNull();
  });

  it('refuses a code whose step was already used', () => {
    const code = totpCode(rfcSecret, now);
    expect(verifyTotp(rfcSecret, code, now, step)).toBeNull();
    expect(verifyTotp(rfcSecret, code, now, step + 1)).toBeNull();
    expect(verifyTotp(rfcSecret, code, now, step - 1)).toBe(step);
  });

  it('refuses an earlier window code once a later step was used', () => {
    const previous = totpCode(rfcSecret, at(1111111111 - 30));
    expect(verifyTotp(rfcSecret, previous, now, step)).toBeNull();
  });

  it('refuses malformed and wrong codes', () => {
    expect(verifyTotp(rfcSecret, '12345', now, null)).toBeNull();
    expect(verifyTotp(rfcSecret, 'abcdef', now, null)).toBeNull();
    expect(verifyTotp(rfcSecret, '1234567', now, null)).toBeNull();
    const wrong = totpCode(rfcSecret, now) === '000000' ? '111111' : '000000';
    expect(verifyTotp(rfcSecret, wrong, now, null)).toBeNull();
  });

  it('ignores surrounding whitespace', () => {
    expect(verifyTotp(rfcSecret, ` ${totpCode(rfcSecret, now)} `, now, null)).toBe(step);
  });
});

describe('secrets', () => {
  it('generates a 20-byte base32 secret', () => {
    const secret = generateSecret();
    expect(secret).toMatch(/^[A-Z2-7]{32}$/);
    expect(base32Decode(secret)).toHaveLength(20);
    expect(generateSecret()).not.toBe(secret);
  });

  it('round-trips base32 and encodes the RFC secret', () => {
    expect(rfcSecret).toBe('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ');
    expect(base32Decode(rfcSecret).toString('ascii')).toBe('12345678901234567890');
    expect(base32Encode(Buffer.from('f'))).toBe('MY');
    expect(base32Decode('my======').toString()).toBe('f');
  });

  it('rejects invalid base32', () => {
    expect(() => base32Decode('GEZ1')).toThrow('invalid base32');
  });
});

describe('otpauthUri', () => {
  it('builds the authenticator URI with the default issuer', () => {
    const uri = new URL(otpauthUri(rfcSecret, 'ana@nortly.dev'));
    expect(uri.protocol).toBe('otpauth:');
    expect(uri.host).toBe('totp');
    expect(decodeURIComponent(uri.pathname)).toBe('/Nortly Admin:ana@nortly.dev');
    expect(uri.searchParams.get('secret')).toBe(rfcSecret);
    expect(uri.searchParams.get('issuer')).toBe('Nortly Admin');
    expect(uri.searchParams.get('algorithm')).toBe('SHA1');
    expect(uri.searchParams.get('digits')).toBe('6');
    expect(uri.searchParams.get('period')).toBe('30');
  });

  it('accepts a custom issuer', () => {
    const uri = new URL(otpauthUri(rfcSecret, 'ana@nortly.dev', 'Nortly Staging'));
    expect(uri.searchParams.get('issuer')).toBe('Nortly Staging');
  });
});
