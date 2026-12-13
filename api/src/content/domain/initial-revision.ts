import { createHash } from 'node:crypto';

export const initialRevisionNumber = 1;

export function initialRevisionId(careerId: string): string {
  return createHash('md5').update(`catalog-revision:${careerId}`).digest('hex').slice(0, 26);
}
