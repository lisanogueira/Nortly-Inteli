import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Icon } from '@/shared/ui/icon';
import { AxisSticker } from './axis-sticker';

function StickerCluster() {
  const { t } = useTranslation('marketing');
  return (
    <div
      aria-hidden="true"
      className="relative mx-auto hidden h-[480px] w-full max-w-[460px] sm:block"
    >
      <AxisSticker kind="prova" className="absolute top-2 left-0 -rotate-6 sm:left-4" />
      <AxisSticker kind="perfil" className="absolute top-24 right-0 rotate-[5deg] sm:right-2" />
      <AxisSticker kind="projeto" className="absolute bottom-0 left-12 -rotate-2 sm:left-24" />
      <span className="absolute top-0 right-6 flex size-24 rotate-12 flex-col items-center justify-center rounded-full bg-ouro text-center pop-ink">
        <Icon name="star" size={22} />
        <span className="font-display text-t4 leading-none font-black text-ink">
          {t('hero.badges.free')}
        </span>
      </span>
      <span className="absolute bottom-24 left-0 flex -rotate-6 items-center gap-1.5 rounded-full bg-rosa px-4 py-2 text-chip font-bold text-ink outline-ink">
        <Icon name="flame" size={18} />
        {t('hero.badges.streak')}
      </span>
      <span className="absolute right-0 bottom-10 flex rotate-3 items-center gap-1.5 rounded-full bg-surface px-4 py-2 text-chip font-bold text-ink outline-ink">
        <Icon name="timer" size={18} />
        {t('hero.badges.time')}
      </span>
    </div>
  );
}

export function LandingHero() {
  const { t } = useTranslation('marketing');
  return (
    <section id="topo" className="overflow-hidden">
      <div className="mx-auto grid w-full max-w-[1180px] items-center gap-10 px-5 pt-8 pb-12 sm:px-8 sm:pt-10 sm:pb-16 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:pt-16 lg:pb-24">
        <div className="flex min-w-0 flex-col items-start gap-6">
          <h1 className="m-0 font-display text-[42px] leading-[0.98] font-black tracking-[-0.03em] text-balance text-ink sm:text-[64px] lg:text-[76px]">
            {t('hero.title')}
          </h1>
          <p className="m-0 max-w-[520px] text-lead text-pretty text-ink-2 sm:text-t4 sm:leading-[30px]">
            {t('hero.lead')}
          </p>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Link
              to="/onboarding"
              className={buttonVariants({
                variant: 'ink',
                block: true,
                className: 'sm:w-auto',
              })}
            >
              {t('hero.start')}
            </Link>
            <Link
              to="/entrar"
              className={buttonVariants({
                variant: 'white',
                block: true,
                className: 'outline-ink sm:w-auto',
              })}
            >
              {t('hero.login')}
            </Link>
          </div>
          <span className="text-sm text-muted">{t('hero.note')}</span>
        </div>
        <div aria-hidden="true" className="flex justify-center sm:hidden">
          <AxisSticker
            kind="prova"
            className="-mr-3 w-[31vw] max-w-[124px] -rotate-6 max-sm:[&_span]:text-t4 max-sm:[&_svg]:w-16"
          />
          <AxisSticker
            kind="perfil"
            className="z-10 w-[31vw] max-w-[124px] max-sm:[&_span]:text-t4 max-sm:[&_svg]:w-16"
          />
          <AxisSticker
            kind="projeto"
            className="-ml-3 w-[31vw] max-w-[124px] rotate-6 max-sm:[&_span]:text-t4 max-sm:[&_svg]:w-16"
          />
        </div>
        <StickerCluster />
      </div>
    </section>
  );
}
