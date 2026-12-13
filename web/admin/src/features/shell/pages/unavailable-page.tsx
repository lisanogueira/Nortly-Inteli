import { useTranslation } from 'react-i18next';
import { StatePanel } from '@/shared/ui/state-panel';
export function Unavailable() {
  const { t } = useTranslation('admin');
  return (
    <main className="mx-auto max-w-3xl p-8">
      <StatePanel
        icon="lock"
        title={t('states.unavailable')}
        description={t('states.unavailableBody')}
      />
    </main>
  );
}
