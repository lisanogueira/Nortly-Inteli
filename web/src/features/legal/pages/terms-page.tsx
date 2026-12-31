import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Icon } from '@/shared/ui/icon';
import { Logo } from '@/shared/ui/logo';

interface SectionProps {
  id: string;
  title: string;
  items: readonly string[];
}

function Section({ id, title, items }: SectionProps) {
  return (
    <section id={id} className="flex scroll-mt-8 flex-col gap-4">
      <h2 className="m-0 font-display text-t2 font-extrabold">{title}</h2>
      <ul className="m-0 flex list-disc flex-col gap-3 pl-5 text-[17px] leading-[27px] text-ink-2">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  );
}

export function TermsPage() {
  const { t } = useTranslation('legal');
  return (
    <main className="mx-auto box-border flex w-full max-w-[720px] flex-col gap-10 px-5 py-10 sm:py-14">
      <div className="flex items-center justify-between gap-4">
        <Logo />
        <Link to="/" className="inline-flex items-center gap-1.5 font-semibold text-ink">
          <Icon name="back" size={18} />
          {t('back')}
        </Link>
      </div>
      <Section
        id="termos"
        title={t('terms.title')}
        items={t('terms.items', { returnObjects: true })}
      />
      <Section
        id="privacidade"
        title={t('privacy.title')}
        items={t('privacy.items', { returnObjects: true })}
      />
      <span className="text-sm text-muted">{t('updated')}</span>
    </main>
  );
}
