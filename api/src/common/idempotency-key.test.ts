import { readIdempotencyKey } from './idempotency-key';

it('accepts 8 to 64 letters, digits, dashes and underscores', () => {
  expect(readIdempotencyKey('abc-DEF_12')).toBe('abc-DEF_12');
  expect(readIdempotencyKey('a'.repeat(64))).toBe('a'.repeat(64));
});

it('rejects a missing, short, long or malformed key with invalid_idempotency_key', () => {
  for (const value of [
    undefined,
    'short',
    'a'.repeat(65),
    'has space!',
    ['abcdefgh', 'abcdefgh'],
  ]) {
    expect(() => readIdempotencyKey(value)).toThrow(
      expect.objectContaining({ status: 422, code: 'invalid_idempotency_key' }),
    );
  }
});
