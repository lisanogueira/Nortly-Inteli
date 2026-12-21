import { useQuery } from '@tanstack/react-query';
import type { AccountInfo } from '../interfaces/account.interface';
import type { PrivacySettings, ProfileOverview } from '../interfaces/profile.interface';
import { accountQueryOptions, profileOverviewQueryOptions } from '../services/profile.queries';

export type PrivacyPageState =
  | { status: 'loading' }
  | { status: 'error'; retry: () => void }
  | {
      status: 'success';
      privacy: PrivacySettings;
      preview: ProfileOverview['preview'];
      hasLinkedin: boolean;
      account: AccountInfo;
    };

export function usePrivacyPage(): PrivacyPageState {
  const overview = useQuery(profileOverviewQueryOptions());
  const account = useQuery(accountQueryOptions());
  if (overview.isPending || account.isPending) return { status: 'loading' };
  if (overview.isError || account.isError) {
    return {
      status: 'error',
      retry: () => {
        void overview.refetch();
        void account.refetch();
      },
    };
  }
  return {
    status: 'success',
    privacy: overview.data.privacy,
    preview: overview.data.preview,
    hasLinkedin: overview.data.connections.linkedin !== null,
    account: account.data,
  };
}
