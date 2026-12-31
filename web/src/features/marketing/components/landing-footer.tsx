import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Logo } from '@/shared/ui/logo';

const links = [
  { id: 'como-funciona', key: 'how' },
  { id: 'recursos', key: 'features' },
  { id: 'roadmap', key: 'roadmap' },
  { id: 'perguntas', key: 'faq' },
] as const;

export function LandingFooter() {
  const { t } = useTranslation('marketing');
  return (
    <footer className="border-t-[2.5px] border-ink bg-surface">
      <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-8 px-5 py-8 sm:flex-row sm:items-start sm:justify-between sm:px-8 sm:py-12">
        <div className="flex max-w-[320px] flex-col gap-3">
          <Logo />
          <p className="text-body text-ink-2">{t('footer.tagline')}</p>
          <p className="text-sm text-muted">{t('footer.disclaimer')}</p>
        </div>
        <nav className="hidden flex-col gap-3 sm:flex" aria-label={t('footer.sectionLabel')}>
          <span className="text-kick font-bold text-muted">{t('footer.sectionLabel')}</span>
          {links.map((link) => (
            <a
              key={link.id}
              href={`#${link.id}`}
              className="text-body font-semibold text-ink-2 no-underline hover:text-ink"
            >
              {t(`footer.${link.key}`)}
            </a>
          ))}
          <Link
            to="/entrar"
            className="text-body font-semibold text-ink-2 no-underline hover:text-ink"
          >
            {t('footer.enter')}
          </Link>
        </nav>
      </div>
      <div className="border-t border-line">
        <p className="mx-auto w-full max-w-[1180px] px-5 py-5 text-sm text-muted sm:px-8">
          {t('footer.rights')}
        </p>
      </div>
    </footer>
  );
}
