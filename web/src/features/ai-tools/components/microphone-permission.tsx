import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';
import { IconTile } from '@/shared/ui/icon-tile';

export interface MicrophonePermissionProps {
  denied: boolean;
  requesting: boolean;
  onAllow: () => void;
  onBack: () => void;
}

export function MicrophonePermission({
  denied,
  requesting,
  onAllow,
  onBack,
}: MicrophonePermissionProps) {
  const { t } = useTranslation('aiTools');
  if (denied) {
    return (
      <Card role="alert" className="max-w-[860px] gap-4">
        <Chip tone="erro" className="self-start">
          {t('interview.denied.badge')}
        </Chip>
        <h2 className="text-t2 font-extrabold">{t('interview.denied.title')}</h2>
        <p className="text-lead text-ink-2">{t('interview.denied.body')}</p>
        <div className="flex flex-wrap gap-3">
          <Button loading={requesting} onClick={onAllow}>
            {t('interview.denied.retry')}
          </Button>
          <Link to="/ia" className={buttonVariants({ variant: 'secondary' })}>
            {t('interview.denied.back')}
          </Link>
        </div>
      </Card>
    );
  }
  return (
    <Card className="max-w-[860px] gap-4">
      <IconTile icon="microphone" tone="azulTint" size="lg" iconSize={32} />
      <h2 className="text-t2 font-extrabold">{t('interview.permission.title')}</h2>
      <p className="text-lead text-ink-2">{t('interview.permission.body')}</p>
      <div className="flex flex-wrap gap-3">
        <Button loading={requesting} onClick={onAllow}>
          {t('interview.permission.allow')}
        </Button>
        <Button variant="secondary" onClick={onBack}>
          {t('interview.back')}
        </Button>
      </div>
    </Card>
  );
}
