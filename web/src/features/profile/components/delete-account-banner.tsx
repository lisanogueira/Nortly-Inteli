import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';

export interface DeleteAccountBannerProps {
  onStart: () => void;
}

export function DeleteAccountBanner({ onStart }: DeleteAccountBannerProps) {
  const { t } = useTranslation('profile');
  return (
    <Card tone="erroTint" className="flex-row flex-wrap items-center gap-4.5">
      <div className="min-w-0 flex-[1_1_220px]">
        <div className="text-lab font-bold text-erro-deep">{t('privacy.danger.title')}</div>
        <span className="text-ink-2">{t('privacy.danger.body')}</span>
      </div>
      <Button variant="white" className="grow text-erro-deep sm:grow-0" onClick={onStart}>
        {t('privacy.danger.cta')}
      </Button>
    </Card>
  );
}
