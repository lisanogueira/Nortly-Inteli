import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Logo } from '@/shared/ui/logo';
import { AuthShapes } from './auth-shapes';

export interface AuthLayoutProps {
  children: ReactNode;
  showTerms?: boolean;
}

export function AuthLayout({ children, showTerms = false }: AuthLayoutProps) {
  const { t } = useTranslation('auth');
  return (
    <div className="flex min-h-screen bg-surface lg:bg-bg">
      <section className="relative hidden flex-1 flex-col justify-between overflow-hidden bg-teal px-[72px] py-16 lg:flex">
        <Logo size="lg" onColor className="relative" />
        <AuthShapes />
        <div className="relative flex max-w-[520px] flex-col gap-5">
          <p className="text-[60px] leading-[62px] font-extrabold tracking-[-0.02em]">
            {t('hero.title')}
          </p>
          <p className="text-[21px] leading-[31px]">{t('hero.lead')}</p>
        </div>
        <span className="relative text-[16px] font-semibold">{t('hero.footnote')}</span>
      </section>
      <main className="box-border flex w-full flex-none flex-col justify-center gap-[18px] bg-surface px-6 py-16 sm:px-20 lg:w-[560px]">
        <Logo className="mb-6 lg:hidden" />
        {children}
        {showTerms ? <span className="text-sm text-muted">{t('terms')}</span> : null}
      </main>
    </div>
  );
}
