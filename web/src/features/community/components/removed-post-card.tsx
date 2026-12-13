import { useTranslation } from 'react-i18next';
import { Card } from '@/shared/ui/card';
import { Icon } from '@/shared/ui/icon';

export function RemovedPostCard() {
  const { t } = useTranslation('community');
  return (
    <Card role="status" className="gap-1.5">
      <span className="flex items-center gap-2 text-lab font-bold text-ink-2">
        <Icon name="block" size={20} />
        {t('postPage.removedTitle')}
      </span>
      <p className="text-sm text-muted">{t('postPage.removedBody')}</p>
    </Card>
  );
}
