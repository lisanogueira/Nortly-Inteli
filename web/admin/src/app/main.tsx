import { StrictMode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { RouterProvider } from '@tanstack/react-router';
import { QueryClient } from '@tanstack/react-query';
import { createI18n } from '@/shared/i18n/i18n';
import { AdminProviders } from './providers';
import { resources } from './i18n-resources';
import { createAdminRouter } from './router';
import './styles.css';
let reactRoot: Root | undefined;
let cancelled = false;
import.meta.hot?.dispose(() => {
  cancelled = true;
  reactRoot?.unmount();
});
async function bootstrap() {
  const root = document.getElementById('root');
  if (!root) throw new Error('Root element missing');
  if (__ADMIN_API_MOCK__) {
    const { startMocking } = await import('../mocks/browser');
    await startMocking();
  }
  const i18n = await createI18n('pt-BR', resources);
  if (cancelled) return;
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 15000 }, mutations: { retry: false } },
  });
  reactRoot = createRoot(root);
  reactRoot.render(
    <StrictMode>
      <AdminProviders i18n={i18n} queryClient={queryClient}>
        <RouterProvider router={createAdminRouter()} />
      </AdminProviders>
    </StrictMode>,
  );
}
void bootstrap();
