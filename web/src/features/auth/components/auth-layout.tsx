import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Logo } from '@/shared/ui/logo';
import { TermsNotice } from '@/features/legal';
import { AxisSticker } from '@/features/marketing';

export interface AuthLayoutProps {
  children: ReactNode;
  showTerms?: boolean;
}

export function AuthLayout({ children, showTerms = false }: AuthLayoutProps) {
  const { t } = useTranslation('auth');
  return (
    <div className="flex min-h-screen bg-surface lg:bg-bg">
      <section className="relative hidden flex-1 flex-col justify-between overflow-hidden border-r-[2.5px] border-ink bg-violet-tint px-[72px] py-16 lg:flex">
        <Logo size="lg" className="relative" />
        <div aria-hidden="true" className="relative flex items-end gap-4 py-6">
          <AxisSticker kind="prova" className="w-[150px] -rotate-6" />
          <AxisSticker kind="perfil" className="w-[150px] translate-y-[-28px] rotate-3" />
          <AxisSticker kind="projeto" className="w-[150px] -rotate-2" />
        </div>
        <div className="relative flex max-w-[520px] flex-col gap-5">
          <p className="font-display text-[56px] leading-[0.98] font-black tracking-[-0.03em]">
            {t('hero.title')}
          </p>
          <p className="text-[19px] leading-[29px] text-ink-2">{t('hero.lead')}</p>
        </div>
        <span className="relative text-[16px] font-semibold">{t('hero.footnote')}</span>
      </section>
      <main className="box-border flex w-full flex-none flex-col justify-center gap-[18px] bg-surface px-6 py-16 sm:px-20 lg:w-[560px]">
        <Logo className="mb-6 lg:hidden" />
        {children}
        {showTerms ? <TermsNotice /> : null}
      </main>
    </div>
  );
}
