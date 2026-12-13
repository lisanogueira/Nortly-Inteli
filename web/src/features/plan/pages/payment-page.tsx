import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { AppPage } from '@/features/shell';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Icon } from '@/shared/ui/icon';
import { Skeleton } from '@/shared/ui/skeleton';
import { StatePanel } from '@/shared/ui/state-panel';
import { PaymentSummary } from '../components/payment-summary';
import { usePaymentPage, type PaymentPageState } from '../hooks/use-payment-page';
import { PaymentStep } from './payment-step';

type PaymentReady = Extract<PaymentPageState, { status: 'success' }>;

function PaymentView({ page }: { page: PaymentReady }) {
  const { t } = useTranslation('plan');
  const { plan, checkout } = page;
  if (plan.subscription.tier === 'paid' && checkout.step !== 'success') {
    return (
      <StatePanel
        icon="check"
        tone="teal"
        title={t('payment.already.title')}
        description={t('payment.already.body')}
      >
        <Link to="/plano" className={buttonVariants()}>
          {t('payment.already.cta')}
        </Link>
      </StatePanel>
    );
  }
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-start gap-5 md:flex-row">
        <PaymentSummary plan={plan} />
        <PaymentStep plan={plan} checkout={checkout} />
      </div>
    </div>
  );
}

export function PaymentPage() {
  const { t } = useTranslation('plan');
  const page = usePaymentPage();
  return (
    <AppPage
      kicker={t('payment.kicker')}
      title={t('payment.title')}
      back={
        <Link to="/plano" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
          <Icon name="back" size={20} />
          {t('payment.back')}
        </Link>
      }
    >
      {page.status === 'loading' ? <Skeleton className="h-96 rounded-28" /> : null}
      {page.status === 'error' ? (
        <StatePanel
          icon="offline"
          tone="erroTint"
          title={t('error.title')}
          description={t('error.body')}
          actionLabel={t('error.retry')}
          onAction={page.retry}
        />
      ) : null}
      {page.status === 'success' ? <PaymentView page={page} /> : null}
    </AppPage>
  );
}
