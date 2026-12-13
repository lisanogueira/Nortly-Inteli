import { Navigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Icon } from '@/shared/ui/icon';
import { Logo } from '@/shared/ui/logo';
import { adminEnv } from '@admin/shared/lib/env';
import { useAdminSession } from '../hooks/use-admin-session';
import { useLogin } from '../hooks/use-login';

const previewRoles = { founder: 'founder', reviewer: 'reviewer', newcomer: 'newcomer' } as const;

export function LoginPage() {
  const { t } = useTranslation('adminAuth');
  const { session } = useAdminSession();
  const model = useLogin();
  if (session?.stage === 'active') return <Navigate to="/" />;
  if (session) return <Navigate to="/entrar/segundo-fator" />;
  return (
    <main className="grid min-h-dvh grid-cols-1 lg:grid-cols-2">
      <aside className="flex flex-col justify-between gap-12 bg-teal p-8 lg:p-16">
        <Logo size="lg" />
        <div className="flex max-w-lg flex-col gap-5">
          <Icon name="shield" size={56} />
          <h1 className="text-page font-extrabold">{t('login.restricted')}</h1>
          <p className="text-lead">{t('login.description')}</p>
        </div>
        {adminEnv.apiMock && <span className="text-sm font-bold">{t('demo')}</span>}
      </aside>
      <div className="flex items-center justify-center p-6 lg:p-16">
        <Card className="w-full max-w-lg gap-6" padding="lg">
          {model.failure && (
            <div role="alert" className="flex flex-col gap-2 rounded-16 bg-erro-tint p-4">
              <strong className="text-erro-deep">{t(`login.errors.${model.failure}.title`)}</strong>
              <p className="text-sm text-ink-2">{t(`login.errors.${model.failure}.body`)}</p>
            </div>
          )}
          <h2 className="text-t1 font-extrabold">{t('login.title')}</h2>
          <p className="text-lead text-ink-2">{t('login.lead')}</p>
          {adminEnv.apiMock && (
            <label className="flex flex-col gap-2 text-sm font-bold">
              {t('login.demoRole')}
              <select
                value={model.previewRole}
                onChange={(event) => {
                  model.setPreviewRole(event.target.value as typeof model.previewRole);
                }}
                className="min-h-12 rounded-12 border-2 border-control bg-surface px-3"
              >
                <option value={previewRoles.founder}>{t('roles.founder')}</option>
                <option value={previewRoles.reviewer}>{t('roles.reviewer')}</option>
                <option value={previewRoles.newcomer}>{t('login.demoNewcomer')}</option>
              </select>
            </label>
          )}
          <Button variant="secondary" block loading={model.pending} onClick={model.start}>
            <Icon name="google" />
            {t('login.google')}
          </Button>
          <p className="text-sm text-muted">{t('login.policy')}</p>
        </Card>
      </div>
    </main>
  );
}
