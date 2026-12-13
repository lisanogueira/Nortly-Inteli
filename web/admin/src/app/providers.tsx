import type { ReactNode } from 'react';
import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { I18nextProvider } from 'react-i18next';
import type { i18n } from 'i18next';
import { ToastProvider } from '@/shared/ui/toast-provider';
import { AdminSessionProvider } from '@admin/features/auth';
export function AdminProviders({
  children,
  queryClient,
  i18n,
}: {
  children: ReactNode;
  queryClient: QueryClient;
  i18n: i18n;
}) {
  return (
    <QueryClientProvider client={queryClient}>
      <I18nextProvider i18n={i18n}>
        <ToastProvider>
          <AdminSessionProvider>{children}</AdminSessionProvider>
        </ToastProvider>
      </I18nextProvider>
    </QueryClientProvider>
  );
}
