import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Icon } from '@/shared/ui/icon';

const roles = ['frontend', 'backend', 'data', 'mobile', 'devops', 'ux'] as const;

export function LandingHero() {
  const { t } = useTranslation('marketing');
  return (
    <section id="topo" className="relative overflow-hidden">
      <div className="mx-auto flex w-full max-w-[880px] flex-col items-center gap-6 px-5 pt-14 pb-14 text-center sm:px-8 sm:pt-24 sm:pb-20">
        <span className="inline-flex items-center gap-2 rounded-full bg-teal-tint px-4 py-1.5 text-kick font-bold text-teal-deep">
          <Icon name="sparkle" size={16} />
          {t('hero.kicker')}
        </span>
        <h1 className="font-display text-t1 font-extrabold text-balance text-ink sm:text-score lg:text-hero">
          {t('hero.title')}
        </h1>
        <p className="max-w-[620px] text-lead text-pretty text-ink-2 sm:text-t4">
          {t('hero.lead')}
        </p>
        <div className="flex w-full flex-col items-center gap-3 sm:w-auto sm:flex-row">
          <Link
            to="/onboarding"
            className={buttonVariants({ variant: 'primary', block: true, className: 'sm:w-auto' })}
          >
            {t('hero.start')}
            <Icon name="chevronRight" size={20} />
          </Link>
          <Link
            to="/entrar"
            className={buttonVariants({
              variant: 'secondary',
              block: true,
              className: 'sm:w-auto',
            })}
          >
            {t('hero.login')}
          </Link>
        </div>
        <span className="text-sm text-muted">{t('hero.note')}</span>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <span className="text-sm font-semibold text-muted">{t('hero.rolesLabel')}</span>
          {roles.map((role) => (
            <span
              key={role}
              className="rounded-full bg-sunken px-3 py-1 text-chip font-semibold text-ink-2"
            >
              {t(`hero.roles.${role}`)}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
