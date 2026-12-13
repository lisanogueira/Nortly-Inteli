import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { formatNumber } from '@/shared/lib/format';
import { Avatar } from '@/shared/ui/avatar';
import { cardVariants } from '@/shared/ui/card-variants';
import { Icon } from '@/shared/ui/icon';
import { useCareerNames } from '../hooks/use-career-names';
import type { Mentor } from '../interfaces/mentor.interface';
import { MentorBadge } from './mentor-badge';

export interface MentorCardProps {
  mentor: Mentor;
}

export function MentorCard({ mentor }: MentorCardProps) {
  const { t } = useTranslation('community');
  const { nameOf } = useCareerNames();
  return (
    <Link
      to="/pessoas/$personId"
      params={{ personId: mentor.id }}
      aria-label={t('mentors.open', { name: mentor.name })}
      className={cardVariants({ className: 'w-full flex-row items-center gap-3.5 py-5' })}
    >
      <Avatar name={mentor.name} src={mentor.avatarUrl} tone="violet" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-lab font-bold">{mentor.name}</span>
        <span className="text-sm text-muted">{mentor.title}</span>
        <span className="text-sm text-muted">
          {mentor.careerId
            ? t('mentors.helped', {
                career: nameOf(mentor.careerId),
                helped: formatNumber(mentor.helpedCount),
              })
            : t('mentors.helpedOnly', { helped: formatNumber(mentor.helpedCount) })}
        </span>
      </span>
      <MentorBadge />
      <Icon name="chevronRight" size={20} className="text-muted" />
    </Link>
  );
}
