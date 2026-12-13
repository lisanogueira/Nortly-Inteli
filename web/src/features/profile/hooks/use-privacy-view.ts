import { useLogout } from '@/features/auth';
import { useAccountActions } from './use-account-actions';
import { useDeleteAccount } from './use-delete-account';
import { usePrivacyToggle } from './use-privacy-toggle';

export function usePrivacyView(email: string) {
  return {
    toggle: usePrivacyToggle(),
    actions: useAccountActions(email),
    deletion: useDeleteAccount(),
    session: useLogout(),
  };
}
