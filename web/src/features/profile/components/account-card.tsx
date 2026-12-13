import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { listRowClass } from '@/shared/ui/list-row';
import type { AccountInfo } from '../interfaces/account.interface';

export interface AccountCardProps {
  account: AccountInfo;
  passwordAge: string;
  sendingReset: boolean;
  loggingOut: boolean;
  onChangePassword: () => void;
  onLogout: () => void;
}

export function AccountCard({
  account,
  passwordAge,
  sendingReset,
  loggingOut,
  onChangePassword,
  onLogout,
}: AccountCardProps) {
  const { t } = useTranslation('profile');
  return (
    <Card padding="none" className="gap-0 px-7 py-3">
      <h2 className="pt-3.5 pb-1.5 text-t3 font-extrabold">{t('privacy.account.title')}</h2>
      <div className={listRowClass}>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-lab font-bold">{account.name}</span>
          <span className="text-sm text-muted">{account.email}</span>
        </span>
      </div>
      {account.phone ? (
        <div className={listRowClass}>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-lab font-bold">{t('privacy.account.phone')}</span>
            <span className="text-sm text-muted">{account.phone}</span>
          </span>
        </div>
      ) : null}
      <div className={listRowClass}>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-lab font-bold">{t('privacy.account.howYouEnter')}</span>
          <span className="text-sm text-muted">
            {t(`privacy.account.providers.${account.provider}`)}
          </span>
        </span>
      </div>
      {account.provider === 'email' ? (
        <div className={listRowClass}>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-lab font-bold">{t('privacy.account.password')}</span>
            <span className="text-sm text-muted">{passwordAge}</span>
          </span>
          <Button variant="secondary" size="sm" loading={sendingReset} onClick={onChangePassword}>
            {t('privacy.account.change')}
          </Button>
        </div>
      ) : null}
      <div className={listRowClass}>
        <Button variant="secondary" size="sm" loading={loggingOut} onClick={onLogout}>
          {t('privacy.account.logout')}
        </Button>
      </div>
    </Card>
  );
}
