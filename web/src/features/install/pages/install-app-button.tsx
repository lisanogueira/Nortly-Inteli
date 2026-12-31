import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Icon } from '@/shared/ui/icon';
import { InstallGuideDialog } from '../components/install-guide-dialog';
import { useInstallApp } from '../hooks/use-install-app';

export interface InstallAppButtonProps {
  variant?: 'ghost' | 'ink';
}

export function InstallAppButton({ variant = 'ghost' }: InstallAppButtonProps) {
  const { t } = useTranslation('install');
  const app = useInstallApp();
  if (!app.available) return null;
  return (
    <>
      <Button variant={variant} block className="sm:w-auto" onClick={app.install}>
        <Icon name="download" size={20} />
        {t('button')}
      </Button>
      <InstallGuideDialog open={app.guideOpen} guide={app.guide} onClose={app.closeGuide} />
    </>
  );
}
