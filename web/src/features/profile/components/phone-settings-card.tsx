import { useTranslation } from 'react-i18next';
import { useLogout } from '@/features/auth';
import { InstallAppMenuItem } from '@/features/install';
import { IndependenceNote } from '@/features/legal';
import { useTheme } from '@/features/shell';
import { Card } from '@/shared/ui/card';
import { Icon } from '@/shared/ui/icon';

const rowClass =
  'flex min-h-14 cursor-pointer items-center gap-3 rounded-16 border-0 bg-transparent px-3 text-left text-body font-bold text-ink hover:bg-sunken';

export function PhoneSettingsCard() {
  const { t } = useTranslation('profile');
  const theme = useTheme();
  const session = useLogout();
  return (
    <div className="flex flex-col gap-3 md:hidden">
      <Card padding="none" className="gap-1 p-2">
        <InstallAppMenuItem />
        <button
          type="button"
          className={rowClass}
          onClick={() => {
            theme.setDark(!theme.dark);
          }}
        >
          <Icon name={theme.dark ? 'sun' : 'moon'} size={20} />
          {t(theme.dark ? 'phone.lightTheme' : 'phone.darkTheme')}
        </button>
        <button
          type="button"
          className={rowClass}
          disabled={session.loggingOut}
          onClick={session.logout}
        >
          <Icon name="logout" size={20} />
          {t('phone.logout')}
        </button>
      </Card>
      <IndependenceNote className="px-2" />
    </div>
  );
}
