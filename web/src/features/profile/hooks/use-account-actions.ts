import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/shared/ui/toast-context';
import type { AccountInfo, BlockedPerson, SavedResultKind } from '../interfaces/account.interface';
import { profileKeys } from '../services/profile.queries';
import { profileService } from '../services/profile.service';

export function useAccountActions(email: string) {
  const { t } = useTranslation('profile');
  const toast = useToast();
  const queryClient = useQueryClient();
  const storeAccount = (account: AccountInfo) => {
    queryClient.setQueryData(profileKeys.account(), account);
  };
  const unblock = useMutation({
    mutationFn: (person: BlockedPerson) => profileService.unblock(person.id),
    onSuccess: (account, person) => {
      storeAccount(account);
      toast.success(t('privacy.blocked.unblocked', { name: person.name }));
    },
    onError: () => {
      toast.error(t('privacy.blocked.unblockError'));
    },
  });
  const clear = useMutation({
    mutationFn: (kind: SavedResultKind) => profileService.clearSavedResults(kind),
    onSuccess: (account) => {
      storeAccount(account);
      toast.success(t('privacy.saved.cleared'));
    },
    onError: () => {
      toast.error(t('privacy.saved.clearError'));
    },
  });
  const reset = useMutation({
    mutationFn: () => profileService.sendPasswordReset(),
    onSuccess: () => {
      toast.success(t('privacy.account.resetSent', { email }));
    },
    onError: () => {
      toast.error(t('privacy.account.resetError'));
    },
  });
  return {
    pendingUnblockId: unblock.isPending ? unblock.variables.id : null,
    pendingClearKind: clear.isPending ? clear.variables : null,
    sendingReset: reset.isPending,
    unblock: (person: BlockedPerson) => {
      unblock.mutate(person);
    },
    clearSaved: (kind: SavedResultKind) => {
      clear.mutate(kind);
    },
    resetPassword: () => {
      reset.mutate();
    },
  };
}

export type AccountActions = ReturnType<typeof useAccountActions>;
