import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';

export interface TrailApprovedProps {
  career: string;
}

export function TrailApproved({ career }: TrailApprovedProps) {
  const { t } = useTranslation('mentorship');
  return (
    <section className="flex flex-col items-start gap-3 rounded-28 bg-violet p-10 text-ink">
      <h2 role="status" className="font-display text-[40px] leading-[44px] font-extrabold">
        {t('trail.approved.title')}
      </h2>
      <p className="text-lead">{t('trail.approved.lead', { career })}</p>
      <Link to="/perfil" className={buttonVariants({ variant: 'white' })}>
        {t('trail.approved.back')}
      </Link>
    </section>
  );
}

export interface TrailFeedbackProps {
  kind: 'adjust' | 'refused';
  onAction: () => void;
}

export function TrailFeedback({ kind, onAction }: TrailFeedbackProps) {
  const { t } = useTranslation('mentorship');
  return (
    <Card className="max-w-[820px] gap-3">
      <Chip tone={kind === 'adjust' ? 'brasa' : 'erro'} className="self-start">
        {t(`trail.${kind}.chip`)}
      </Chip>
      <h2 role="status" className="text-t2 font-extrabold">
        {t(`trail.${kind}.title`)}
      </h2>
      <p className="text-lead text-ink-2">{t(`trail.${kind}.lead`)}</p>
      <div>
        <Button onClick={onAction}>{t(`trail.${kind}.cta`)}</Button>
      </div>
    </Card>
  );
}
