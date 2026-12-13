import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';

export function ConflictBanner({
  canKeep,
  canUseServer,
  pending,
  onKeep,
  onUseServer,
}: {
  canKeep: boolean;
  canUseServer: boolean;
  pending: boolean;
  onKeep: () => void;
  onUseServer: () => void;
}) {
  const { t } = useTranslation('adminTrails');
  return (
    <div role="alert" className="flex flex-col gap-3 rounded-20 bg-brasa-tint p-5 text-brasa-deep">
      <strong>{t('conflictTitle')}</strong>
      <p>{t('conflictLead')}</p>
      <div className="flex flex-wrap gap-3">
        <Button variant="white" size="sm" disabled={!canKeep} loading={pending} onClick={onKeep}>
          {t('keepMine')}
        </Button>
        <Button variant="white" size="sm" disabled={!canUseServer} onClick={onUseServer}>
          {t('useServer')}
        </Button>
      </div>
    </div>
  );
}
