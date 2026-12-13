import { Navigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Card } from '@/shared/ui/card';
import { Logo } from '@/shared/ui/logo';
import { useAdminSession } from '../hooks/use-admin-session';
import { useMfaEnrollment } from '../hooks/use-mfa-enrollment';
import { useMfaChallenge } from '../hooks/use-mfa-challenge';
import { MfaChallengePage } from './mfa-challenge-page';
import { MfaEnrollmentPage } from './mfa-enrollment-page';

export function SecondFactorPage() {
  const { t } = useTranslation('adminAuth');
  const { session, pending } = useAdminSession();
  const enrollment = useMfaEnrollment(session?.stage === 'mfa_enrollment');
  const challenge = useMfaChallenge();
  if (challenge.locked) return <Navigate to="/entrar" search={{ erro: 'mfa_bloqueado' }} />;
  if (pending) return <div role="status">{t('mfa.loading')}</div>;
  if (!session) return <Navigate to="/entrar" />;
  if (session.stage === 'active' && !enrollment.recoveryCodes) return <Navigate to="/" />;
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-8 p-6">
      <Logo size="lg" />
      <Card className="w-full max-w-lg gap-6" padding="lg">
        {session.stage === 'mfa_challenge' ? (
          <MfaChallengePage model={challenge} />
        ) : (
          <MfaEnrollmentPage model={enrollment} />
        )}
      </Card>
    </main>
  );
}
