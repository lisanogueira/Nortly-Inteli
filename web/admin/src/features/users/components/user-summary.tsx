import { useTranslation } from 'react-i18next';
import { formatDate, formatDateTime } from '@/shared/lib/format';
import type { AdminUserDetail } from '../interfaces/user.interface';

export function UserSummary({ item }: { item: AdminUserDetail }) {
  const { t } = useTranslation('adminUsers');
  return (
    <section className="flex flex-col gap-4 rounded-28 bg-surface p-6">
      <h2 className="text-t2 font-bold">{t('authorized')}</h2>
      <p>{t('planValue', { plan: t(`plans.${item.plan}`) })}</p>
      <p>{t('createdValue', { date: formatDate(item.createdAt) })}</p>
      <p>{t('careerValue', { career: item.career?.name ?? t('noCareer') })}</p>
      <p>{t(item.onboardingCompleted ? 'onboardingDone' : 'onboardingPending')}</p>
      {item.purgeAt ? (
        <p role="status" className="rounded-20 bg-sunken p-4 font-bold">
          {t('purgeAt', { date: formatDateTime(item.purgeAt) })}
        </p>
      ) : null}
      <p className="text-sm text-muted">{t('privacy')}</p>
    </section>
  );
}
