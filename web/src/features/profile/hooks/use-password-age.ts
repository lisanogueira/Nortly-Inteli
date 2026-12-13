import { useTranslation } from 'react-i18next';

export function usePasswordAge(): (changedAt: string | null) => string {
  const { t } = useTranslation('profile');
  return (changedAt) => {
    if (!changedAt) return t('privacy.account.passwordNever');
    const changed = new Date(changedAt);
    const now = new Date();
    const months =
      (now.getFullYear() - changed.getFullYear()) * 12 + now.getMonth() - changed.getMonth();
    if (months < 1) return t('privacy.account.passwordToday');
    return t('privacy.account.passwordMonths', { count: months });
  };
}
