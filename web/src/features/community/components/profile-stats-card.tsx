import { useTranslation } from 'react-i18next';
import { formatNumber } from '@/shared/lib/format';
import { Card } from '@/shared/ui/card';
import { Icon } from '@/shared/ui/icon';
import type { Mentor } from '../interfaces/mentor.interface';

export interface ProfileStatsCardProps {
  mentor: Mentor;
}

function StatRow({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex min-h-16 items-center gap-3.5 border-t border-solid border-line py-2 first:border-t-0">
      <span className="w-[70px] font-display text-t1 font-extrabold">{formatNumber(value)}</span>
      <span className="text-lab font-bold">{label}</span>
    </div>
  );
}

export function ProfileStatsCard({ mentor }: ProfileStatsCardProps) {
  const { t } = useTranslation('community');
  return (
    <Card className="w-full min-w-0 flex-1 gap-1">
      <h2 className="mb-1.5 text-t3 font-extrabold">{t('person.statsTitle')}</h2>
      <StatRow value={mentor.helpedCount} label={t('person.helped')} />
      <StatRow
        value={mentor.trailsPublished}
        label={t('person.trails', { count: mentor.trailsPublished })}
      />
      <StatRow value={mentor.answers} label={t('person.answers', { count: mentor.answers })} />
      {mentor.recommendations.length > 0 ? (
        <>
          <h2 className="mt-3.5 mb-1.5 text-t3 font-extrabold">{t('person.recommendations')}</h2>
          <ul className="m-0 flex list-none flex-col p-0">
            {mentor.recommendations.map((item) => (
              <li
                key={item.title}
                className="flex min-h-16 items-center gap-3.5 border-t border-solid border-line py-2 first:border-t-0"
              >
                <span className="flex flex-1 flex-col">
                  <span className="text-lab font-bold">{item.title}</span>
                  <span className="text-sm text-muted">{item.stage}</span>
                </span>
                <Icon name="chevronRight" size={20} className="text-muted" />
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </Card>
  );
}
