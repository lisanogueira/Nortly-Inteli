import { Link, Navigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { adminEnv } from '@admin/shared/lib/env';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Icon } from '@/shared/ui/icon';
import { Logo } from '@/shared/ui/logo';
import { useAdminSession } from '../hooks/use-admin-session';
import { useInvite } from '../hooks/use-invite';

const steps = ['google', 'mfa', 'access'] as const;
const previewTokens = ['convite-demo', 'convite-email', 'convite-expirado'] as const;

export function InvitePage() {
  const { t } = useTranslation('adminAuth');
  const { session } = useAdminSession();
  const model = useInvite();
  if (session?.stage === 'active') return <Navigate to="/" />;
  if (session) return <Navigate to="/entrar/segundo-fator" />;
  return (
    <main className="flex min-h-dvh items-center justify-center bg-teal p-6">
      <Card className="w-full max-w-xl gap-6" padding="lg">
        <Logo />
        {model.hasToken ? (
          <>
            <Icon name="shield" size={48} />
            <h1 className="text-t1 font-extrabold">{t('invite.title')}</h1>
            <p className="text-lead text-ink-2">{t('invite.lead')}</p>
            <ol className="flex flex-col gap-3">
              {steps.map((step) => (
                <li key={step} className="rounded-16 bg-sunken p-4">
                  <strong>{t(`invite.steps.${step}.title`)}</strong>
                  <p className="text-sm text-ink-2">{t(`invite.steps.${step}.body`)}</p>
                </li>
              ))}
            </ol>
            {model.failed ? (
              <p role="alert" className="rounded-16 bg-erro-tint p-4 text-erro-deep">
                {t('invite.failed')}
              </p>
            ) : null}
            <Button block loading={model.pending} onClick={model.accept}>
              <Icon name="google" />
              {t('login.google')}
            </Button>
            <p className="text-sm text-muted">{t('invite.policy')}</p>
          </>
        ) : (
          <div role="alert" className="flex flex-col gap-3 rounded-16 bg-erro-tint p-5">
            <strong className="text-erro-deep">{t('login.errors.convite_invalido.title')}</strong>
            <p className="text-sm text-ink-2">{t('invite.missing')}</p>
            <Link to="/entrar" className="font-bold text-teal-deep underline">
              {t('invite.toLogin')}
            </Link>
            {adminEnv.apiMock ? (
              <div className="flex flex-col gap-1 text-sm">
                <span className="font-bold">{t('invite.previewTokens')}</span>
                {previewTokens.map((token) => (
                  <Link
                    key={token}
                    to="/convite"
                    search={{ token }}
                    className="text-teal-deep underline"
                  >
                    {t(`invite.previewToken.${token}`)}
                  </Link>
                ))}
              </div>
            ) : null}
          </div>
        )}
      </Card>
    </main>
  );
}
