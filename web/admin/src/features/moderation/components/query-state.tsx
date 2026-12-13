import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
interface QueryStateProps {
  status: 'loading' | 'error' | 'empty';
  retry?: () => void;
}
export function QueryState({ status, retry }: QueryStateProps) {
  const { t } = useTranslation('adminModeration');
  return (
    <section
      role={status === 'error' ? 'alert' : 'status'}
      className="rounded-28 bg-surface p-8 text-ink-2"
    >
      <p>{t(status)}</p>
      {retry ? (
        <Button variant="secondary" onClick={retry}>
          {t('retry')}
        </Button>
      ) : null}
    </section>
  );
}
