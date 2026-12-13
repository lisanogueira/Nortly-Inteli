import { decodeAuditCursor, encodeAuditCursor } from './audit-cursor';

const cursor = { at: new Date('2026-10-24T12:00:00.123Z'), id: '01jbaudit00000000000000000' };

it('round-trips a cursor', () => {
  expect(decodeAuditCursor(encodeAuditCursor(cursor))).toEqual(cursor);
});

it('rejects a malformed cursor', () => {
  expect(decodeAuditCursor('not-a-cursor')).toBeNull();
  expect(
    decodeAuditCursor(Buffer.from('2026-10-24T12:00:00.123Z').toString('base64url')),
  ).toBeNull();
  expect(decodeAuditCursor(Buffer.from(`yesterday|${cursor.id}`).toString('base64url'))).toBeNull();
  expect(
    decodeAuditCursor(Buffer.from(`2026-10-24T12:00:00.123Z|${cursor.id}|x`).toString('base64url')),
  ).toBeNull();
  expect(
    decodeAuditCursor(Buffer.from('2026-10-24T12:00:00.123Z|SHORT').toString('base64url')),
  ).toBeNull();
});
