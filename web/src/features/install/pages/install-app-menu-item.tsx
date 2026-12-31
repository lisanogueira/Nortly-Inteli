import { useTranslation } from 'react-i18next';
import { Icon } from '@/shared/ui/icon';
import { InstallGuideDialog } from '../components/install-guide-dialog';
import { useInstallApp } from '../hooks/use-install-app';

export function InstallAppMenuItem() {
  const { t } = useTranslation('install');
  const app = useInstallApp();
  if (!app.available) return null;
  return (
    <>
      <button
        type="button"
        onClick={app.install}
        className="flex min-h-14 cursor-pointer items-center gap-3 rounded-16 border-0 bg-teal-tint px-3 text-left text-body font-bold text-ink"
      >
        <Icon name="download" size={20} />
        {t('button')}
      </button>
      <InstallGuideDialog open={app.guideOpen} guide={app.guide} onClose={app.closeGuide} />
    </>
  );
}
