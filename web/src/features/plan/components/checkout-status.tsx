import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Card } from '@/shared/ui/card';
import { IconTile } from '@/shared/ui/icon-tile';
import { Spinner } from '@/shared/ui/spinner';

export function CheckoutProcessing() {
  const { t } = useTranslation('plan');
  return (
    <Card role="status" className="min-w-0 flex-1 items-center py-12 text-center">
      <Spinner size={56} className="text-teal-deep" />
      <span className="font-display text-t2 font-extrabold">{t('checkout.processingTitle')}</span>
      <span className="text-lead text-ink-2">{t('checkout.processingBody')}</span>
    </Card>
  );
}

export interface CheckoutSuccessProps {
  paidLimit: number;
}

export function CheckoutSuccess({ paidLimit }: CheckoutSuccessProps) {
  const { t } = useTranslation('plan');
  return (
    <Card role="status" className="min-w-0 flex-1 items-start gap-4">
      <IconTile icon="check" tone="teal" size="lg" iconSize={32} />
      <span className="font-display text-t1 font-extrabold">{t('checkout.successTitle')}</span>
      <span className="text-lead text-ink-2">
        {t('checkout.successBody', { count: paidLimit })}
      </span>
      <div className="flex flex-wrap gap-3">
        <Link to="/ia" className={buttonVariants()}>
          {t('checkout.successCta')}
        </Link>
        <Link to="/plano" className={buttonVariants({ variant: 'secondary' })}>
          {t('checkout.successBack')}
        </Link>
      </div>
    </Card>
  );
}

export interface CheckoutRefusedProps {
  onRetry: () => void;
}

export function CheckoutRefused({ onRetry }: CheckoutRefusedProps) {
  const { t } = useTranslation('plan');
  return (
    <Card role="alert" className="min-w-0 flex-1 items-start gap-4">
      <IconTile icon="card" tone="erroTint" size="lg" iconSize={30} />
      <span className="font-display text-t2 font-extrabold">{t('checkout.refusedTitle')}</span>
      <span className="text-lead text-ink-2">{t('checkout.refusedBody')}</span>
      <div className="flex flex-wrap gap-3">
        <Button onClick={onRetry}>{t('checkout.refusedRetry')}</Button>
        <Link to="/plano" className={buttonVariants({ variant: 'secondary' })}>
          {t('checkout.back')}
        </Link>
      </div>
    </Card>
  );
}
