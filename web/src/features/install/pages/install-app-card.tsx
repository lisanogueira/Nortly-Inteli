import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Icon } from '@/shared/ui/icon';
import { InstallGuideDialog } from '../components/install-guide-dialog';
import { useInstallApp } from '../hooks/use-install-app';

export function InstallAppCard() {
  const { t } = useTranslation('install');
  const app = useInstallApp();
  if (!app.available) return null;
  return (
    <Card>
      <h2 className="text-t3 font-extrabold">{t('card.title')}</h2>
      <p className="m-0 text-body text-ink-2">{t('card.body')}</p>
      <Button block onClick={app.install}>
        <Icon name="download" size={20} />
        {t('button')}
      </Button>
      <InstallGuideDialog open={app.guideOpen} guide={app.guide} onClose={app.closeGuide} />
    </Card>
  );
}
