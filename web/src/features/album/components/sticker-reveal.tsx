import { Link } from '@tanstack/react-router';
import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Icon } from '@/shared/ui/icon';
import type { Sticker } from '../interfaces/album.interface';
import { StickerCard } from './sticker-card';
import { StickerCardBack } from './sticker-card-back';
import { stickerRarity, toneFor } from './sticker-visuals';

export interface StickerRevealProps {
  sticker: Sticker;
  remaining: number;
  onShare: () => void;
  onDismiss: () => void;
}

function focusOnMount(element: HTMLButtonElement | null) {
  element?.focus({ preventScroll: true });
}

export function StickerReveal({ sticker, remaining, onShare, onDismiss }: StickerRevealProps) {
  const { t } = useTranslation('album');
  const rarity = stickerRarity[sticker.id];
  const title = t(`stickers.${sticker.id}.title`);
  const rayStyle: CSSProperties & Record<'--ray-color', string> = {
    '--ray-color': toneFor(sticker).ray,
  };
  return (
    <div
      role="dialog"
      aria-modal="true"
      data-sticker-reveal=""
      aria-label={t('reveal.label', { title })}
      className="fixed inset-0 z-70 animate-fade overflow-hidden bg-stage"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 size-[900px] -translate-1/2"
      >
        <div className="size-full animate-rays rounded-full tcg-rays opacity-40" style={rayStyle} />
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 size-[420px] -translate-1/2 animate-burst rounded-full bg-white/40 blur-2xl"
      />
      <div className="relative box-border flex size-full flex-col items-center justify-center-safe gap-5 overflow-y-auto p-6">
        <button
          type="button"
          tabIndex={-1}
          aria-label={t('dialog.close')}
          onClick={onDismiss}
          className="absolute inset-0 cursor-default border-0 bg-transparent p-0"
        />
        <span className="relative animate-card-rise font-display text-t2 font-extrabold text-white">
          {t(rarity === 'ultra' ? 'reveal.kickerUltra' : 'reveal.kicker')}
        </span>
        <div className="relative w-[min(300px,68vw,calc((100dvh-330px)*0.7))] min-w-[180px] [perspective:1200px]">
          <div className="relative animate-card-flip tcg-3d">
            <div className="tcg-backface-hidden">
              <StickerCard sticker={{ ...sticker, isNew: false }} size="lg" interactive />
            </div>
            <div className="absolute inset-0 rotate-y-180 tcg-backface-hidden">
              <StickerCardBack />
            </div>
          </div>
        </div>
        <div className="relative flex animate-card-rise flex-col items-center gap-4 [animation-delay:1.3s]">
          <p className="max-w-[420px] text-center text-lead text-white/80">
            {t('reveal.body', { title })}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <Button ref={focusOnMount} onClick={onShare}>
              <Icon name="send" size={20} />
              {t('viewer.share')}
            </Button>
            <Link
              to="/album"
              onClick={onDismiss}
              className={buttonVariants({ variant: 'white', className: 'text-ink' })}
            >
              {t('reveal.album')}
            </Link>
            <Button
              variant="ghost"
              className="text-white/80 hover:bg-white/10 hover:text-white"
              onClick={onDismiss}
            >
              {remaining > 0 ? t('reveal.next', { count: remaining }) : t('reveal.continue')}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
