import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/shared/ui/toast-context';
import { ApiError } from '@/shared/lib/api-error';
import type {
  ConnectInput,
  ConnectionProvider,
  ProfileConnections,
  ProfileOverview,
} from '../interfaces/profile.interface';
import { profileKeys } from '../services/profile.queries';
import { profileService } from '../services/profile.service';

interface ConnectionChange {
  provider: ConnectionProvider;
  connect: boolean;
  input?: ConnectInput;
}

type ConnectErrorKey =
  'connections.github.notFound' | 'connections.github.invalid' | 'connections.connectError';

function connectErrorKey(error: unknown): ConnectErrorKey {
  if (error instanceof ApiError && error.code === 'github_user_not_found') {
    return 'connections.github.notFound';
  }
  if (error instanceof ApiError && error.code === 'invalid_body') {
    return 'connections.github.invalid';
  }
  return 'connections.connectError';
}

export function useConnections() {
  const { t } = useTranslation('profile');
  const toast = useToast();
  const queryClient = useQueryClient();
  const change = useMutation({
    mutationFn: ({ provider, connect, input }: ConnectionChange) =>
      connect ? profileService.connect(provider, input) : profileService.disconnect(provider),
    onSuccess: (connections: ProfileConnections, { provider, connect }) => {
      const current = queryClient.getQueryData<ProfileOverview>(profileKeys.overview());
      if (current) {
        queryClient.setQueryData<ProfileOverview>(profileKeys.overview(), {
          ...current,
          connections,
        });
      }
      toast.success(
        t(connect ? 'connections.connected' : 'connections.disconnected', {
          provider: t(`connections.${provider}.title`),
        }),
      );
    },
    onError: (_error, { connect }) => {
      if (!connect) toast.error(t('connections.error'));
    },
  });
  return {
    pendingProvider: change.isPending ? change.variables.provider : null,
    githubError:
      change.isError && change.variables.connect && change.variables.provider === 'github'
        ? t(connectErrorKey(change.error))
        : null,
    connectGithub: (input: ConnectInput) => {
      change.mutate({ provider: 'github', connect: true, input });
    },
    toggle: (provider: ConnectionProvider, connect: boolean) => {
      change.mutate({ provider, connect });
    },
  };
}

export type ConnectionsController = ReturnType<typeof useConnections>;
