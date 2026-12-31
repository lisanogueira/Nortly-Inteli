import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Logo } from '@/shared/ui/logo';

const sections = [
  { id: 'como-funciona', key: 'how' },
  { id: 'recursos', key: 'features' },
  { id: 'roadmap', key: 'roadmap' },
  { id: 'perguntas', key: 'faq' },
] as const;

export function LandingNav() {
  const { t } = useTranslation('marketing');
  return (
    <header className="sticky top-3 z-20 px-3 sm:px-5">
      <nav
        aria-label={t('aria.primaryNav')}
        className="mx-auto flex w-full max-w-[1180px] items-center justify-between gap-2 rounded-full bg-surface py-2 pr-2 pl-4 outline-ink sm:gap-4 sm:pl-5"
      >
        <a href="#topo" aria-label={t('aria.home')} className="no-underline">
          <Logo />
        </a>
        <div className="hidden items-center gap-7 lg:flex">
          {sections.map((section) => (
            <a
              key={section.id}
              href={`#${section.id}`}
              className="text-sm font-semibold whitespace-nowrap text-ink-2 no-underline hover:text-ink"
            >
              {t(`nav.${section.key}`)}
            </a>
          ))}
        </div>
        <div className="flex items-center gap-0.5 sm:gap-2">
          <Link
            to="/entrar"
            className={buttonVariants({
              variant: 'ghost',
              size: 'sm',
              className: 'px-2.5 max-[350px]:hidden sm:px-[18px]',
            })}
          >
            {t('nav.login')}
          </Link>
          <Link
            to="/onboarding"
            className={buttonVariants({
              variant: 'ink',
              size: 'sm',
              className: 'px-4 sm:px-[18px]',
            })}
          >
            {t('nav.start')}
          </Link>
        </div>
      </nav>
    </header>
  );
}
