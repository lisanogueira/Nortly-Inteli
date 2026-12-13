import { useTranslation } from 'react-i18next';

const monthKeys = [
  'jan',
  'feb',
  'mar',
  'apr',
  'may',
  'jun',
  'jul',
  'aug',
  'sep',
  'oct',
  'nov',
  'dec',
] as const;

export function useLongDate(): (isoDate: string | null) => string {
  const { t } = useTranslation('plan');
  return (isoDate) => {
    if (!isoDate) return '';
    const date = new Date(isoDate);
    const monthKey = monthKeys[date.getMonth()] ?? 'jan';
    return t('dateLong', { day: date.getDate(), month: t(`months.${monthKey}`) });
  };
}
