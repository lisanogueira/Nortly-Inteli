import { z } from 'zod';
import type { AppError } from './app-error';
import { cursorId, cursorInstant, decodeCursor, encodeCursor, parseCursor } from './cursor';

const schema = z.tuple([z.string(), cursorInstant.nullable(), cursorId]);
const at = new Date('2026-10-24T12:00:00.123Z');
const id = '01jbaudit00000000000000000';

it('round-trips a tuple through an opaque base64url string', () => {
  const raw = encodeCursor(['pending', at.toISOString(), id]);
  expect(raw).toMatch(/^[A-Za-z0-9_-]+$/);
  expect(decodeCursor(raw, schema)).toEqual(['pending', at, id]);
  expect(decodeCursor(encodeCursor(['refused', null, id]), schema)).toEqual(['refused', null, id]);
});

it('returns null for a cursor that does not match the schema', () => {
  expect(parseCursor('not-a-cursor', schema)).toBeNull();
  expect(parseCursor(encodeCursor(['pending', 'yesterday', id]), schema)).toBeNull();
  expect(
    parseCursor(encodeCursor(['pending', '2026-10-24T12:00:00+03:00', id]), schema),
  ).toBeNull();
  expect(parseCursor(encodeCursor(['pending', at.toISOString(), 'SHORT']), schema)).toBeNull();
  expect(parseCursor(encodeCursor(['pending', at.toISOString(), id, 'x']), schema)).toBeNull();
});

it('throws 422 invalid_query when decoding an invalid cursor', () => {
  expect(() => decodeCursor('not-a-cursor', schema)).toThrow(
    expect.objectContaining<Partial<AppError>>({ status: 422, code: 'invalid_query' }),
  );
});
