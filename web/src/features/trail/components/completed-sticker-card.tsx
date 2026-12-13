import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';
import { Icon } from '@/shared/ui/icon';

export function CompletedStickerCard() {
  const { t } = useTranslation('trail');
  return (
    <Card className="flex-row items-center gap-5">
      <span className="flex size-[84px] flex-none items-center justify-center rounded-30 bg-azul text-ink">
        <Icon name="shield" size={40} />
      </span>
      <div className="flex flex-col gap-0.5">
        <Chip tone="brasa" className="self-start">
          {t('completed.sticker.chip')}
        </Chip>
        <span className="font-display text-t2 font-extrabold">{t('completed.sticker.title')}</span>
        <span className="text-sm text-muted">{t('completed.sticker.caption')}</span>
      </div>
      <Link to="/album" className={`${buttonVariants({ variant: 'secondary' })} ml-auto`}>
        {t('completed.sticker.action')}
      </Link>
    </Card>
  );
}
