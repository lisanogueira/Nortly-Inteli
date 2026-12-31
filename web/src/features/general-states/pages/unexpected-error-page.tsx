import { useTranslation } from 'react-i18next';
import { StatePanel } from '@/shared/ui/state-panel';
import { useReloadAfterUpdate } from '../hooks/use-reload-after-update';

export interface UnexpectedErrorPageProps {
  error: unknown;
}

export function UnexpectedErrorPage({ error }: UnexpectedErrorPageProps) {
  const { t } = useTranslation('states');
  const reloading = useReloadAfterUpdate(error);
  if (reloading) return null;
  return (
    <main className="flex min-h-[70vh] min-w-0 flex-1 items-center justify-center px-4 py-8">
      <div className="w-full max-w-[560px]">
        <StatePanel
          icon="refresh"
          tone="erroTint"
          title={t('unexpected.title')}
          description={t('unexpected.description')}
          actionLabel={t('unexpected.action')}
          onAction={() => {
            window.location.reload();
          }}
        />
      </div>
    </main>
  );
}
