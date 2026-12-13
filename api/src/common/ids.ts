import { createHash, randomBytes } from 'node:crypto';
import { ulid } from 'ulid';

const idPattern = /^[0-9a-z]{26}$/;

export function newId(): string {
  return ulid().toLowerCase();
}

export function isId(value: string): boolean {
  return idPattern.test(value);
}

export function newToken(): string {
  return randomBytes(32).toString('base64url');
}

export function hashToken(raw: string): string {
  return createHash('sha256').update(raw).digest('hex');
}
