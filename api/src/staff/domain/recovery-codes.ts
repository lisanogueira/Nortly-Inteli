import { randomBytes } from 'node:crypto';
import { hashToken } from '../../common/ids';
import { base32Encode } from './totp';

export const recoveryCodeCount = 10;
const codeBytes = 5;
const groupLength = 4;

function newRecoveryCode(): string {
  const compact = base32Encode(randomBytes(codeBytes)).toLowerCase();
  return `${compact.slice(0, groupLength)}-${compact.slice(groupLength)}`;
}

export function generateRecoveryCodes(): string[] {
  const codes = new Set<string>();
  while (codes.size < recoveryCodeCount) codes.add(newRecoveryCode());
  return [...codes];
}

export function recoveryCodeHash(code: string): string {
  return hashToken(code.toLowerCase().replace(/[^a-z2-7]/g, ''));
}
