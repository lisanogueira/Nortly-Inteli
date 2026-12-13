import { z } from 'zod';
import { ValidationError } from './app-error';

export type CursorPart = string | number | null;

export const cursorInstant = z.iso
  .datetime()
  .transform((iso) => new Date(iso))
  .refine((date) => !Number.isNaN(date.getTime()));

export const cursorId = z.string().regex(/^[0-9a-z]{26}$/);

export function encodeCursor(parts: readonly CursorPart[]): string {
  return Buffer.from(JSON.stringify(parts)).toString('base64url');
}

function decodeJson(raw: string): unknown {
  try {
    const parsed: unknown = JSON.parse(Buffer.from(raw, 'base64url').toString('utf8'));
    return parsed;
  } catch {
    return undefined;
  }
}

export function parseCursor<T>(raw: string, schema: z.ZodType<T>): T | null {
  const result = schema.safeParse(decodeJson(raw));
  return result.success ? result.data : null;
}

export function invalidCursor(): ValidationError {
  return new ValidationError(
    [{ path: ['cursor'], message: 'Invalid cursor' }],
    'invalid_query',
    'Invalid cursor',
  );
}

export function decodeCursor<T>(raw: string, schema: z.ZodType<T>): T {
  const value = parseCursor(raw, schema);
  if (value === null) throw invalidCursor();
  return value;
}
