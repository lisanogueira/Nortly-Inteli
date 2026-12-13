export type ConnectionKind = 'linkedin' | 'github';

export function parseConnectionKind(value: string): ConnectionKind | null {
  return value === 'linkedin' || value === 'github' ? value : null;
}
