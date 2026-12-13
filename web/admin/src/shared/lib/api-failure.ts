import { toApiError } from '@/shared/lib/api-error';

export type FailureKind = 'forbidden' | 'conflict' | 'invalid' | 'failure';

export interface Failure {
  kind: FailureKind;
  key: string;
  details: unknown;
}

function kindOf(status: number): FailureKind {
  if (status === 403) return 'forbidden';
  if (status === 409) return 'conflict';
  if (status === 422) return 'invalid';
  return 'failure';
}

export function createFailureResolver(specificCodes: ReadonlySet<string>) {
  return (error: unknown): Failure => {
    const { status, code, details } = toApiError(error);
    return {
      kind: kindOf(status),
      key: specificCodes.has(code) ? code : kindOf(status),
      details,
    };
  };
}
