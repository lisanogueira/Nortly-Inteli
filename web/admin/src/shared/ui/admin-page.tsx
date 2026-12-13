import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Chip } from '@/shared/ui/chip';
export interface AdminPageProps {
  title: string;
  kicker?: string;
  lead?: string;
  actions?: ReactNode;
  children: ReactNode;
}
export function AdminPage({ title, kicker, lead, actions, children }: AdminPageProps) {
  const { t } = useTranslation('admin');
  return (
    <section className="flex min-w-0 flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          {kicker ? <span className="text-kick font-semibold text-muted">{kicker}</span> : null}
          <h1 className="text-page font-extrabold tracking-[-0.02em] text-balance">{title}</h1>
          {lead ? <p className="max-w-3xl text-lead text-ink-2">{lead}</p> : null}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Chip tone="teal" icon="shield">
            {t('mfa')}
          </Chip>
          {actions}
        </div>
      </header>
      {children}
    </section>
  );
}
