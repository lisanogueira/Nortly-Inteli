import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Icon } from '@/shared/ui/icon';
import { TextField } from '@/shared/ui/text-field';
import { AuthHeading } from '../components/auth-heading';
import { AuthLayout } from '../components/auth-layout';
import { FormError } from '../components/form-error';
import { useResetPasswordPage } from '../hooks/use-reset-password-page';

export interface ResetPasswordPageProps {
  token: string | undefined;
}

export function ResetPasswordPage({ token }: ResetPasswordPageProps) {
  const { t } = useTranslation('auth');
  const page = useResetPasswordPage(token);

  const links = (
    <div className="flex flex-col items-start gap-1">
      <Link to="/esqueci-senha" className={buttonVariants({ variant: 'ghost' })}>
        {t('reset.requestNew')}
      </Link>
      <Link to="/entrar" className={buttonVariants({ variant: 'ghost' })}>
        <Icon name="back" size={18} />
        {t('reset.back')}
      </Link>
    </div>
  );

  if (page.status === 'invalid') {
    return (
      <AuthLayout>
        <span className="flex size-[72px] items-center justify-center rounded-26 bg-erro-tint text-erro-deep">
          <Icon name="warning" size={36} strokeWidth={2.8} />
        </span>
        <AuthHeading title={t('reset.invalidTitle')} />
        <p role="alert" className="text-lead text-ink-2">
          {t('reset.invalidBody')}
        </p>
        {links}
      </AuthLayout>
    );
  }

  const { errors } = page.form.formState;
  return (
    <AuthLayout>
      <AuthHeading title={t('reset.title')} lead={t('reset.lead')} />
      <form noValidate onSubmit={page.submit} className="flex flex-col gap-[18px]">
        <TextField
          label={t('reset.password')}
          type="password"
          autoComplete="new-password"
          error={errors.password?.message}
          {...page.form.register('password')}
        />
        <TextField
          label={t('reset.confirm')}
          type="password"
          autoComplete="new-password"
          error={errors.confirm?.message}
          {...page.form.register('confirm')}
        />
        <FormError message={errors.root?.message} />
        <Button type="submit" block loading={page.submitting}>
          {t('reset.submit')}
        </Button>
      </form>
      {links}
    </AuthLayout>
  );
}
