import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { buttonVariants } from '@/shared/ui/button-variants';
import { AxisSticker } from './axis-sticker';

export function LandingCta() {
  const { t } = useTranslation('marketing');
  return (
    <section className="px-5 pb-16 sm:px-8 sm:pb-24">
      <div className="mx-auto grid w-full max-w-[1180px] items-center gap-8 rounded-[36px] bg-teal px-6 py-12 pop-ink sm:px-12 sm:py-16 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div className="flex flex-col items-start gap-5">
          <h2 className="m-0 font-display text-[36px] leading-[1.02] font-black tracking-[-0.025em] text-balance text-ink sm:text-[56px]">
            {t('cta.title')}
          </h2>
          <p className="m-0 max-w-[480px] text-lead text-ink">{t('cta.lead')}</p>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Link
              to="/onboarding"
              className={buttonVariants({ variant: 'ink', block: true, className: 'sm:w-auto' })}
            >
              {t('cta.start')}
            </Link>
            <Link
              to="/entrar"
              className={buttonVariants({
                variant: 'white',
                block: true,
                className: 'outline-ink sm:w-auto',
              })}
            >
              {t('cta.login')}
            </Link>
          </div>
        </div>
        <AxisSticker kind="prova" className="hidden rotate-6 lg:block" />
      </div>
    </section>
  );
}
