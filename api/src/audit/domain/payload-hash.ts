import { createHash } from 'node:crypto';

function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical);
  if (value instanceof Date) return value.toISOString();
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([, field]) => field !== undefined)
        .sort(([left], [right]) => (left < right ? -1 : 1))
        .map(([name, field]) => [name, canonical(field)]),
    );
  }
  return value ?? null;
}

export function stableJson(value: unknown): string {
  return JSON.stringify(canonical(value));
}

export function idempotencyPayloadHash(payload: unknown): string {
  return createHash('sha256').update(stableJson(payload)).digest('hex');
}
