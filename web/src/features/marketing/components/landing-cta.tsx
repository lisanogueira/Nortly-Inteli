import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Icon } from '@/shared/ui/icon';

export function LandingCta() {
  const { t } = useTranslation('marketing');
  return (
    <section className="px-5 py-16 sm:px-8 sm:py-24">
      <div className="mx-auto flex w-full max-w-[1120px] flex-col items-center gap-6 overflow-hidden rounded-32 bg-teal px-6 py-14 text-center sm:px-10 sm:py-20">
        <h2 className="max-w-[640px] font-display text-t1 font-extrabold text-balance text-ink sm:text-score">
          {t('cta.title')}
        </h2>
        <p className="max-w-[520px] text-lead text-pretty text-ink">{t('cta.lead')}</p>
        <div className="flex w-full flex-col items-center gap-3 sm:w-auto sm:flex-row">
          <Link
            to="/onboarding"
            className={buttonVariants({ variant: 'ink', block: true, className: 'sm:w-auto' })}
          >
            {t('cta.start')}
            <Icon name="chevronRight" size={20} />
          </Link>
          <Link
            to="/entrar"
            className={buttonVariants({ variant: 'white', block: true, className: 'sm:w-auto' })}
          >
            {t('cta.login')}
          </Link>
        </div>
      </div>
    </section>
  );
}
