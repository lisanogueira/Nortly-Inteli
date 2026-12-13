import { AesSecretCipher } from './aes-secret-cipher';

const key = '0123456789abcdef'.repeat(4);
const jwtSecret = 'test-secret-that-is-at-least-32-chars';

function cipherWith(
  overrides: Partial<ConstructorParameters<typeof AesSecretCipher>[0]> = {},
): AesSecretCipher {
  return new AesSecretCipher({
    NODE_ENV: 'test',
    JWT_SECRET: jwtSecret,
    ADMIN_MFA_ENCRYPTION_KEY: key,
    ...overrides,
  });
}

function tamper(part: string): string {
  const bytes = Buffer.from(part, 'base64url');
  bytes[0] = (bytes[0] ?? 0) ^ 0xff;
  return bytes.toString('base64url');
}

it('round-trips a secret in the iv.tag.ciphertext base64url format', () => {
  const cipher = cipherWith();
  const payload = cipher.encrypt('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ');
  expect(payload).toMatch(/^[\w-]+\.[\w-]+\.[\w-]+$/);
  const [iv = '', tag = ''] = payload.split('.');
  expect(Buffer.from(iv, 'base64url')).toHaveLength(12);
  expect(Buffer.from(tag, 'base64url')).toHaveLength(16);
  expect(cipher.decrypt(payload)).toBe('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ');
});

it('uses a fresh iv for every encryption', () => {
  const cipher = cipherWith();
  expect(cipher.encrypt('same')).not.toBe(cipher.encrypt('same'));
});

it('rejects a tampered ciphertext, tag or iv', () => {
  const cipher = cipherWith();
  const [iv = '', tag = '', body = ''] = cipher.encrypt('secret value').split('.');
  expect(() => cipher.decrypt(`${iv}.${tag}.${tamper(body)}`)).toThrow();
  expect(() => cipher.decrypt(`${iv}.${tamper(tag)}.${body}`)).toThrow();
  expect(() => cipher.decrypt(`${tamper(iv)}.${tag}.${body}`)).toThrow();
});

it('rejects a malformed payload', () => {
  const cipher = cipherWith();
  expect(() => cipher.decrypt('not-a-payload')).toThrow('invalid_ciphertext');
  expect(() => cipher.decrypt('a.b')).toThrow('invalid_ciphertext');
});

it('rejects a payload encrypted with another key', () => {
  const other = cipherWith({ ADMIN_MFA_ENCRYPTION_KEY: 'f'.repeat(64) });
  expect(() => cipherWith().decrypt(other.encrypt('secret'))).toThrow();
});

it('derives a development key from JWT_SECRET outside production', () => {
  const first = cipherWith({ ADMIN_MFA_ENCRYPTION_KEY: undefined });
  const second = cipherWith({ ADMIN_MFA_ENCRYPTION_KEY: undefined, NODE_ENV: 'development' });
  expect(second.decrypt(first.encrypt('secret'))).toBe('secret');
  expect(() => cipherWith().decrypt(first.encrypt('secret'))).toThrow();
});

it('refuses to start in production without a key', () => {
  expect(() => cipherWith({ ADMIN_MFA_ENCRYPTION_KEY: undefined, NODE_ENV: 'production' })).toThrow(
    'ADMIN_MFA_ENCRYPTION_KEY is required in production',
  );
});
