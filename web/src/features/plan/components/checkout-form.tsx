import type { BaseSyntheticEvent } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Card } from '@/shared/ui/card';
import { TextField } from '@/shared/ui/text-field';
import type { CheckoutFormValues } from '../interfaces/plan.interface';

export interface CheckoutFormProps {
  form: UseFormReturn<CheckoutFormValues>;
  price: string;
  onSubmit: (event?: BaseSyntheticEvent) => void;
}

export function CheckoutForm({ form, price, onSubmit }: CheckoutFormProps) {
  const { t } = useTranslation('plan');
  const { errors } = form.formState;
  return (
    <Card className="min-w-0 flex-1">
      <h2 className="text-t3 font-extrabold">{t('checkout.title')}</h2>
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-3.5">
        <TextField
          label={t('checkout.cardNumber')}
          inputMode="numeric"
          autoComplete="cc-number"
          placeholder={t('checkout.cardNumberPlaceholder')}
          error={errors.cardNumber?.message}
          {...form.register('cardNumber')}
        />
        <div className="flex gap-3">
          <TextField
            className="min-w-0 flex-1"
            label={t('checkout.expiry')}
            autoComplete="cc-exp"
            placeholder={t('checkout.expiryPlaceholder')}
            error={errors.expiry?.message}
            {...form.register('expiry')}
          />
          <TextField
            className="min-w-0 flex-1"
            label={t('checkout.cvc')}
            inputMode="numeric"
            autoComplete="cc-csc"
            placeholder={t('checkout.cvcPlaceholder')}
            error={errors.cvc?.message}
            {...form.register('cvc')}
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit">{t('checkout.pay', { price })}</Button>
          <Link to="/plano" className={buttonVariants({ variant: 'ghost' })}>
            {t('checkout.back')}
          </Link>
        </div>
        <span className="text-center text-xs text-muted">{t('checkout.testHint')}</span>
      </form>
    </Card>
  );
}
