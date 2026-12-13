import { useTranslation } from 'react-i18next';
import { Skeleton } from '@/shared/ui/skeleton';

const optionRows = ['a', 'b', 'c', 'd'];

export function OnboardingSkeleton() {
  const { t } = useTranslation('onboarding');
  return (
    <div role="status" aria-label={t('loading')} className="flex flex-col gap-5">
      <Skeleton className="h-5 w-28" />
      <Skeleton className="h-12 w-4/5" />
      <Skeleton className="h-6 w-3/5" />
      <div className="flex flex-col gap-3">
        {optionRows.map((row) => (
          <Skeleton key={row} className="h-[76px] w-full rounded-24" />
        ))}
      </div>
      <Skeleton className="h-14 w-[300px] rounded-20" />
    </div>
  );
}
