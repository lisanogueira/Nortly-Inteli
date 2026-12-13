import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';
import type { MentorshipState, MentorshipStatus } from '../interfaces/mentorship.interface';

const statusTone = {
  none: 'neutral',
  pending: 'brasa',
  verified: 'violet',
  refused: 'erro',
} as const;

export interface MentorshipSectionCardProps {
  mentorship: MentorshipState;
}

function SectionActions({ status }: { status: MentorshipStatus }) {
  const { t } = useTranslation('mentorship');
  if (status === 'verified') {
    return (
      <div className="flex flex-wrap gap-3">
        <Link to="/mentoria/trilha" className={buttonVariants({ variant: 'secondary' })}>
          {t('section.cta.verified')}
        </Link>
        <Link to="/comunidade" className={buttonVariants({ variant: 'secondary' })}>
          {t('section.cta.verifiedSecondary')}
        </Link>
      </div>
    );
  }
  return (
    <Link to="/perfil/mentoria" className={buttonVariants({ variant: 'secondary' })}>
      {t(`section.cta.${status}`)}
    </Link>
  );
}

export function MentorshipSectionCard({ mentorship }: MentorshipSectionCardProps) {
  const { t } = useTranslation('mentorship');
  const { status } = mentorship;
  return (
    <Card className="gap-3">
      <div className="flex items-center justify-between">
        <h2 className="text-t3 font-extrabold">{t('section.title')}</h2>
        <Chip tone={statusTone[status]}>{t(`section.status.${status}`)}</Chip>
      </div>
      <p className="text-ink-2">
        {t(`section.body.${status}`, {
          days: status === 'refused' ? mentorship.retryDays : mentorship.reviewBusinessDays,
        })}
      </p>
      <div className="self-start">
        <SectionActions status={status} />
      </div>
    </Card>
  );
}

export function MentorshipSectionRetry({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation('mentorship');
  return (
    <Card className="gap-3">
      <h2 className="text-t3 font-extrabold">{t('section.title')}</h2>
      <p className="text-sm text-muted">{t('error.body')}</p>
      <div>
        <Button variant="secondary" size="sm" onClick={onRetry}>
          {t('error.retry')}
        </Button>
      </div>
    </Card>
  );
}
