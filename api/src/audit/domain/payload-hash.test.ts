import { idempotencyPayloadHash, stableJson } from './payload-hash';

it('serializes objects with sorted keys at every level', () => {
  expect(stableJson({ b: 1, a: { d: [{ y: 2, x: 1 }], c: null } })).toBe(
    '{"a":{"c":null,"d":[{"x":1,"y":2}]},"b":1}',
  );
});

it('drops undefined fields and writes dates as ISO strings', () => {
  expect(stableJson({ at: new Date('2026-10-24T12:00:00.000Z'), skip: undefined })).toBe(
    '{"at":"2026-10-24T12:00:00.000Z"}',
  );
  expect(stableJson(undefined)).toBe('null');
});

it('hashes equal payloads to the same sha256 regardless of key order', () => {
  const hash = idempotencyPayloadHash({ version: 2, reason: 'ok' });
  expect(hash).toMatch(/^[0-9a-f]{64}$/);
  expect(idempotencyPayloadHash({ reason: 'ok', version: 2 })).toBe(hash);
  expect(idempotencyPayloadHash({ reason: 'ok', version: 3 })).not.toBe(hash);
  expect(idempotencyPayloadHash([1, 2])).not.toBe(idempotencyPayloadHash([2, 1]));
});
