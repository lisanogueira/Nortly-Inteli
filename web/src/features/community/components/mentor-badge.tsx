import { useTranslation } from 'react-i18next';
import { Chip } from '@/shared/ui/chip';

export interface MentorBadgeProps {
  withIcon?: boolean;
  className?: string;
}

export function MentorBadge({ withIcon = false, className = '' }: MentorBadgeProps) {
  const { t } = useTranslation('community');
  if (withIcon) {
    return (
      <Chip tone="violet" icon="shield" className={className}>
        {t('mentorBadge')}
      </Chip>
    );
  }
  return (
    <Chip tone="violet" className={className}>
      {t('mentorBadge')}
    </Chip>
  );
}
