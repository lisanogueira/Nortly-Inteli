import { RouterProvider } from '@tanstack/react-router';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import 'katex/dist/katex.min.css';
import './styles.css';
import { watchInstallPrompt } from '@/features/install';
import { createI18n } from '@/shared/i18n/i18n';
import { createAppContext } from './create-app-context';
import { appResources } from './i18n-resources';
import { AppProviders } from './providers';
import { registerServiceWorker } from './register-service-worker';

async function bootstrap(): Promise<void> {
  if (window.location.hostname === 'app.nortly.com.br') {
    const { pathname, search, hash } = window.location;
    window.location.replace(`https://nortly.com.br${pathname}${search}${hash}`);
    return;
  }

  const rootElement = document.getElementById('root');
  if (!rootElement) throw new Error('Elemento #root não encontrado em index.html');

  const i18n = await createI18n('pt-BR', appResources);
  const { queryClient, router } = createAppContext();

  createRoot(rootElement).render(
    <StrictMode>
      <AppProviders queryClient={queryClient} i18n={i18n}>
        <RouterProvider router={router} />
      </AppProviders>
    </StrictMode>,
  );
}

watchInstallPrompt();
registerServiceWorker();
void bootstrap();
