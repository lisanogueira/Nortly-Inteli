import { AppError, UnauthorizedError } from '../common/app-error';
import { oauthFailurePath } from './admin-oauth-failure';

it('maps the invite errors to their own destinations', () => {
  expect(oauthFailurePath(new UnauthorizedError('invite_invalid', 'x'))).toBe(
    '/entrar?erro=convite_invalido',
  );
  expect(oauthFailurePath(new UnauthorizedError('invite_email_mismatch', 'x'))).toBe(
    '/entrar?erro=convite_email',
  );
});

it('sends any other failure to access denied', () => {
  expect(oauthFailurePath(new UnauthorizedError('admin_access_denied', 'x'))).toBe(
    '/entrar?erro=acesso_negado',
  );
  expect(oauthFailurePath(new AppError(500, 'boom', 'x'))).toBe('/entrar?erro=acesso_negado');
  expect(oauthFailurePath(new Error('plain'))).toBe('/entrar?erro=acesso_negado');
});
