import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Icon } from '@/shared/ui/icon';
import { TextField } from '@/shared/ui/text-field';
import { AuthHeading } from '../components/auth-heading';
import { authLinkClass } from '../components/auth-link';
import { AuthLayout } from '../components/auth-layout';
import { FormError } from '../components/form-error';
import { OAuthButtons } from '../components/oauth-buttons';
import { useLoginPage } from '../hooks/use-login-page';

export interface LoginPageProps {
  passwordReset: boolean;
}

export function LoginPage({ passwordReset }: LoginPageProps) {
  const { t } = useTranslation('auth');
  const page = useLoginPage();
  const { errors } = page.form.formState;

  const notice = passwordReset ? (
    <p role="status" className="rounded-20 bg-teal-tint px-5 py-3 text-sm text-ink">
      {t('login.passwordReset')}
    </p>
  ) : null;

  if (page.step === 'email') {
    return (
      <AuthLayout showTerms>
        {notice}
        <div>
          <Button variant="ghost" onClick={page.showOptions}>
            <Icon name="back" size={18} />
            {t('login.back')}
          </Button>
        </div>
        <AuthHeading title={t('login.emailTitle')} />
        <form noValidate onSubmit={page.submit} className="flex flex-col gap-[18px]">
          <TextField
            label={t('fields.email')}
            type="email"
            autoComplete="email"
            placeholder={t('fields.emailPlaceholder')}
            error={errors.email?.message}
            {...page.form.register('email')}
          />
          <TextField
            label={t('fields.password')}
            type="password"
            autoComplete="current-password"
            placeholder={t('fields.passwordPlaceholder')}
            error={errors.password?.message}
            {...page.form.register('password')}
          />
          <div className="-mt-3">
            <Link to="/esqueci-senha" className={authLinkClass}>
              {t('login.forgot')}
            </Link>
          </div>
          <FormError message={errors.root?.message} />
          <Button type="submit" block loading={page.submitting}>
            {t('login.submit')}
          </Button>
        </form>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout showTerms>
      {notice}
      <AuthHeading title={t('login.title')} />
      <OAuthButtons
        labels={{
          google: t('oauth.google'),
          github: t('oauth.github'),
          email: t('oauth.email'),
        }}
        pendingProvider={page.oauth.pendingProvider}
        onContinue={page.oauth.continueWith}
        onEmail={page.showEmail}
      />
      <span className="text-center text-sm text-muted">{t('login.signupPrompt')}</span>
      <Link to="/onboarding" className={buttonVariants({ variant: 'secondary', block: true })}>
        {t('login.signup')}
      </Link>
    </AuthLayout>
  );
}
