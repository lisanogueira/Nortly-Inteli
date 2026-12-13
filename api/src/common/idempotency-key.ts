import { z } from 'zod';
import { ValidationError } from './app-error';

export const idempotencyKeyHeader = 'idempotency-key';

const idempotencyKeySchema = z.string().regex(/^[A-Za-z0-9_-]{8,64}$/);

export function readIdempotencyKey(value: unknown): string {
  const result = idempotencyKeySchema.safeParse(value);
  if (!result.success) {
    throw new ValidationError(
      result.error.issues,
      'invalid_idempotency_key',
      'Idempotency-Key header must have 8 to 64 letters, digits, dashes or underscores',
    );
  }
  return result.data;
}
