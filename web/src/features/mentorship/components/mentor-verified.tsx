import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Chip } from '@/shared/ui/chip';
import { Icon } from '@/shared/ui/icon';

export function MentorVerified() {
  const { t } = useTranslation('mentorship');
  return (
    <section className="relative flex flex-col gap-3.5 overflow-hidden rounded-28 bg-violet p-11 text-ink">
      <svg
        viewBox="0 0 200 200"
        width="200"
        height="200"
        aria-hidden="true"
        className="absolute -top-[30px] -right-[30px]"
      >
        <circle cx="110" cy="90" r="80" className="fill-surface" opacity="0.45" />
      </svg>
      <span className="relative flex size-[84px] items-center justify-center rounded-30 bg-ink text-surface">
        <Icon name="shield" size={40} />
      </span>
      <p role="status" className="relative text-lead">
        {t('verified.lead')}
      </p>
      <div className="relative flex flex-wrap gap-3">
        <Chip tone="white">{t('verified.chips.recommend')}</Chip>
        <Chip tone="white">{t('verified.chips.create')}</Chip>
      </div>
      <div className="relative flex flex-wrap gap-3">
        <Link to="/mentoria/trilha" className={buttonVariants()}>
          {t('verified.createTrail')}
        </Link>
        <Link to="/perfil" className={buttonVariants({ variant: 'white' })}>
          {t('verified.profile')}
        </Link>
      </div>
    </section>
  );
}
