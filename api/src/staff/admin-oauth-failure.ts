import { AppError } from '../common/app-error';

const accessDeniedPath = '/entrar?erro=acesso_negado';

const failurePaths: Record<string, string> = {
  invite_invalid: '/entrar?erro=convite_invalido',
  invite_email_mismatch: '/entrar?erro=convite_email',
};

export function oauthFailurePath(error: unknown): string {
  if (error instanceof AppError) return failurePaths[error.code] ?? accessDeniedPath;
  return accessDeniedPath;
}
