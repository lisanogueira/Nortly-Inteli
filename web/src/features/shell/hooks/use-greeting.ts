import { useTranslation } from 'react-i18next';

export function useGreeting(name: string): string {
  const { t } = useTranslation('shell');
  const hour = new Date().getHours();
  if (hour < 12) return t('greeting.morning', { name });
  if (hour < 18) return t('greeting.afternoon', { name });
  return t('greeting.evening', { name });
}
