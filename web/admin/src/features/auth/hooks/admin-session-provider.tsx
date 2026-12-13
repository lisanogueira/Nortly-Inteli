import { useEffect, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { setAdminCsrfToken } from '@admin/shared/lib/http';
import { getSession, logout } from '../services/auth.service';
import { SessionContext } from './use-admin-session';
export function AdminSessionProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ['admin-session'],
    queryFn: getSession,
    retry: false,
    refetchOnWindowFocus: true,
    refetchInterval: 60000,
  });
  const signOut = useMutation({
    mutationFn: logout,
    onSettled: () => {
      client.clear();
      client.setQueryData(['admin-session'], null);
    },
  });
  useEffect(() => {
    const expire = () => {
      setAdminCsrfToken(null);
      client.clear();
      client.setQueryData(['admin-session'], null);
    };
    window.addEventListener('nortly-admin-session-expired', expire);
    return () => {
      window.removeEventListener('nortly-admin-session-expired', expire);
    };
  }, [client]);
  return (
    <SessionContext
      value={{
        session: query.data ?? null,
        pending: query.isPending,
        failed: query.isError,
        refresh: () => {
          void query.refetch();
        },
        signOut: () => {
          signOut.mutate();
        },
      }}
    >
      {children}
    </SessionContext>
  );
}
