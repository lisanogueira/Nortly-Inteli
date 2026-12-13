import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { IconTile } from '@/shared/ui/icon-tile';
import type { BrowserPermission } from '../interfaces/notifications.interface';

export interface PermissionBannerProps {
  permission: BrowserPermission;
  onEnable: () => void;
}

export function PermissionBanner({ permission, onEnable }: PermissionBannerProps) {
  const { t } = useTranslation('profile');
  return (
    <Card tone="sunken" className="max-w-[860px] flex-row items-center gap-4.5">
      <IconTile icon="bell" tone="white" />
      <div className="min-w-0 flex-1">
        <div className="text-lab font-bold">{t('notifications.browser.title')}</div>
        <span className="text-sm text-muted">{t(`notifications.browser.${permission}`)}</span>
      </div>
      {permission === 'default' ? (
        <Button variant="white" size="sm" onClick={onEnable}>
          {t('notifications.browser.enable')}
        </Button>
      ) : null}
    </Card>
  );
}
