import { useTranslation } from 'react-i18next';

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

export function useTimeLabel() {
  const { t } = useTranslation('mentorship');
  return {
    sentAt: (isoDate: string): string => {
      const date = new Date(isoDate);
      const now = new Date();
      const time = `${pad(date.getHours())}h${pad(date.getMinutes())}`;
      const sameDay =
        date.getFullYear() === now.getFullYear() &&
        date.getMonth() === now.getMonth() &&
        date.getDate() === now.getDate();
      if (sameDay) return t('time.today', { time });
      return t('time.otherDay', {
        day: pad(date.getDate()),
        month: pad(date.getMonth() + 1),
        time,
      });
    },
    shortDate: (isoDate: string): string => {
      const date = new Date(isoDate);
      return t('time.date', { day: pad(date.getDate()), month: pad(date.getMonth() + 1) });
    },
  };
}
