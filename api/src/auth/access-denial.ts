import { AppError, ForbiddenError } from '../common/app-error';
import type { AccessState } from './domain/access-state';

export function accessDenial(state: AccessState): AppError | null {
  if (state.status === 'suspended') {
    return new AppError(403, 'account_suspended', 'The account is suspended', {
      until: state.until.toISOString(),
    });
  }
  if (state.status === 'banned') {
    return new ForbiddenError('account_banned', 'The account is banned');
  }
  return null;
}

export { issuedBeforePasswordChange } from './domain/access-state';
