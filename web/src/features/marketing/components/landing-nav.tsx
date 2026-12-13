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
    <header className="sticky top-0 z-20 border-b border-line glass">
      <nav
        aria-label={t('aria.primaryNav')}
        className="mx-auto flex w-full max-w-[1120px] items-center justify-between gap-4 px-5 py-3 sm:px-8"
      >
        <a href="#topo" aria-label={t('aria.home')} className="no-underline">
          <Logo />
        </a>
        <div className="hidden items-center gap-7 md:flex">
          {sections.map((section) => (
            <a
              key={section.id}
              href={`#${section.id}`}
              className="text-sm font-semibold text-ink-2 no-underline hover:text-ink"
            >
              {t(`nav.${section.key}`)}
            </a>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <Link to="/entrar" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
            {t('nav.login')}
          </Link>
          <Link to="/onboarding" className={buttonVariants({ variant: 'primary', size: 'sm' })}>
            {t('nav.start')}
          </Link>
        </div>
      </nav>
    </header>
  );
}
