import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Icon } from '@/shared/ui/icon';
import { TextField } from '@/shared/ui/text-field';
import { AuthHeading } from '../components/auth-heading';
import { AuthLayout } from '../components/auth-layout';
import { FormError } from '../components/form-error';
import { useForgotPasswordPage } from '../hooks/use-forgot-password-page';

export function ForgotPasswordPage() {
  const { t } = useTranslation('auth');
  const page = useForgotPasswordPage();
  const { errors } = page.form.formState;

  const backLink = (
    <div>
      <Link to="/entrar" className={buttonVariants({ variant: 'ghost' })}>
        <Icon name="back" size={18} />
        {t('forgot.back')}
      </Link>
    </div>
  );

  if (page.sent) {
    return (
      <AuthLayout>
        <span className="flex size-[72px] items-center justify-center rounded-26 bg-teal-tint text-teal-deep">
          <Icon name="check" size={36} strokeWidth={2.8} />
        </span>
        <AuthHeading title={t('forgot.sentTitle')} />
        <p role="status" className="text-lead text-ink-2">
          {t('forgot.sentBody', { email: page.sentTo })}
        </p>
        <Button variant="secondary" block loading={page.submitting} onClick={page.resend}>
          {t('forgot.resend')}
        </Button>
        {backLink}
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <AuthHeading title={t('forgot.title')} lead={t('forgot.lead')} />
      <form noValidate onSubmit={page.submit} className="flex flex-col gap-[18px]">
        <TextField
          label={t('fields.accountEmail')}
          type="email"
          autoComplete="email"
          placeholder={t('fields.emailPlaceholder')}
          error={errors.email?.message}
          {...page.form.register('email')}
        />
        <FormError message={errors.root?.message} />
        <Button type="submit" block loading={page.submitting}>
          {t('forgot.submit')}
        </Button>
      </form>
      {backLink}
    </AuthLayout>
  );
}
