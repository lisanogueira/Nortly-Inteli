import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { buttonVariants } from '@/shared/ui/button-variants';
import type { Sticker } from '../interfaces/album.interface';
import { StickerCard } from './sticker-card';

export interface StickerRevealManyProps {
  stickers: Sticker[];
  onDismiss: () => void;
}

function focusOnMount(element: HTMLButtonElement | null) {
  element?.focus({ preventScroll: true });
}

export function StickerRevealMany({ stickers, onDismiss }: StickerRevealManyProps) {
  const { t } = useTranslation('album');
  const title = t('reveal.manyTitle', { count: stickers.length });
  return (
    <div
      role="dialog"
      aria-modal="true"
      data-sticker-reveal=""
      aria-label={title}
      className="fixed inset-0 z-70 animate-fade overflow-hidden bg-stage"
    >
      <div className="relative box-border flex size-full flex-col items-center justify-center-safe gap-6 overflow-y-auto p-6">
        <button
          type="button"
          tabIndex={-1}
          aria-label={t('dialog.close')}
          onClick={onDismiss}
          className="absolute inset-0 cursor-default border-0 bg-transparent p-0"
        />
        <span className="relative animate-card-rise text-center font-display text-t2 font-extrabold text-white">
          {title}
        </span>
        <ul className="relative m-0 grid w-full max-w-[560px] list-none grid-cols-2 gap-4 p-0 sm:grid-cols-3">
          {stickers.map((sticker) => (
            <li key={sticker.id} className="animate-card-rise">
              <StickerCard sticker={{ ...sticker, isNew: false }} />
            </li>
          ))}
        </ul>
        <div className="relative flex flex-wrap items-center justify-center gap-2.5">
          <Button ref={focusOnMount} onClick={onDismiss}>
            {t('reveal.continue')}
          </Button>
          <Link
            to="/album"
            onClick={onDismiss}
            className={buttonVariants({ variant: 'white', className: 'text-ink' })}
          >
            {t('reveal.album')}
          </Link>
        </div>
      </div>
    </div>
  );
}
