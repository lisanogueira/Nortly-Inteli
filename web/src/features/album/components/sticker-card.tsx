import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { Icon } from '@/shared/ui/icon';
import type { Sticker } from '../interfaces/album.interface';
import { applyTilt, resetTilt } from './card-tilt';
import {
  groupIcons,
  rarityStars,
  stickerIcons,
  stickerNumber,
  stickerRarity,
  stickerTotal,
  toneFor,
} from './sticker-visuals';

export type StickerCardSize = 'xs' | 'sm' | 'lg';

export interface StickerCardProps {
  sticker: Sticker;
  size?: StickerCardSize;
  interactive?: boolean;
  className?: string;
}

const sizes = {
  xs: {
    frame: 'rounded-14 p-1',
    inner: 'rounded-8 gap-1 p-1',
    title: 'sr-only',
    type: 'hidden',
    typeIcon: 13,
    art: 'min-h-0 flex-1 rounded-8',
    medal: 'size-9',
    medalIcon: 20,
    star: 10,
  },
  sm: {
    frame: 'rounded-18 p-1.5',
    inner: 'rounded-12 gap-1.5 p-2',
    title: 'line-clamp-2 text-left text-sm leading-[18px]',
    type: 'size-6',
    typeIcon: 13,
    art: 'min-h-0 flex-1 rounded-8',
    medal: 'size-14',
    medalIcon: 28,
    star: 11,
  },
  lg: {
    frame: 'rounded-28 p-3',
    inner: 'rounded-20 gap-2 p-4',
    title: 'truncate font-display text-t3',
    type: 'size-9',
    typeIcon: 18,
    art: 'flex-none rounded-14 aspect-[16/10]',
    medal: 'size-24',
    medalIcon: 46,
    star: 15,
  },
} as const;

export function StickerCard({
  sticker,
  size = 'sm',
  interactive = false,
  className,
}: StickerCardProps) {
  const { t } = useTranslation('album');
  const look = sizes[size];
  const rarity = stickerRarity[sticker.id];
  const tone = toneFor(sticker);
  const locked = !sticker.unlocked;
  const number = t('card.number', { number: stickerNumber(sticker.id), total: stickerTotal });
  return (
    <div
      className={cn('[perspective:1100px]', className)}
      onPointerMove={
        interactive
          ? (event) => {
              applyTilt(event.currentTarget, event.clientX, event.clientY);
            }
          : undefined
      }
      onPointerLeave={
        interactive
          ? (event) => {
              resetTilt(event.currentTarget);
            }
          : undefined
      }
    >
      <div
        className={cn(
          'relative box-border flex aspect-[63/88] w-full tcg-tilt flex-col overflow-hidden md:shadow-sheet',
          look.frame,
          locked ? 'bg-line' : tone.frame,
        )}
      >
        <div
          className={cn(
            'box-border flex min-h-0 flex-1 flex-col overflow-hidden bg-surface text-ink',
            look.inner,
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <span className={cn('min-w-0 font-extrabold', look.title, locked ? 'text-ink-2' : '')}>
              {t(`stickers.${sticker.id}.title`)}
            </span>
            <span
              aria-hidden="true"
              className={cn(
                'flex flex-none items-center justify-center rounded-full',
                look.type,
                locked ? 'bg-sunken text-muted' : tone.frame,
              )}
            >
              <Icon name={groupIcons[sticker.group]} size={look.typeIcon} />
            </span>
          </div>
          <div
            className={cn(
              'relative flex items-center justify-center overflow-hidden',
              look.art,
              locked ? 'bg-sunken' : tone.tint,
            )}
          >
            <i
              aria-hidden="true"
              className={cn(
                'absolute -top-1/4 -left-1/5 block aspect-square w-3/5 rounded-full opacity-35',
                locked ? 'bg-line' : tone.frame,
              )}
            />
            <i
              aria-hidden="true"
              className={cn(
                'absolute -right-1/6 -bottom-1/3 block aspect-square w-1/2 rounded-full opacity-25',
                locked ? 'bg-line' : tone.frame,
              )}
            />
            <span
              aria-hidden="true"
              className={cn(
                'relative flex items-center justify-center rounded-full',
                look.medal,
                locked ? 'bg-line text-muted' : `${tone.frame} text-ink`,
              )}
            >
              <Icon
                name={locked ? 'lock' : stickerIcons[sticker.id]}
                size={locked ? look.medalIcon * 0.7 : look.medalIcon}
              />
            </span>
          </div>
          <div
            className={cn(
              'flex items-center gap-2',
              size === 'xs' ? 'justify-center' : 'justify-between',
            )}
          >
            <span
              role="img"
              aria-label={t(`card.rarity.${rarity}`)}
              className={cn('flex items-center gap-0.5', locked ? 'text-control' : tone.deep)}
            >
              {Array.from({ length: rarityStars[rarity] }, (_, index) => (
                <Icon key={index} name="star" size={look.star} className="fill-current" />
              ))}
              {size === 'lg' ? (
                <span className="ml-1.5 text-xs font-bold">{t(`card.rarity.${rarity}`)}</span>
              ) : null}
            </span>
            {size === 'xs' ? null : <span className="font-mono text-xs text-muted">{number}</span>}
          </div>
          {size === 'lg' ? (
            <>
              <p className="line-clamp-3 text-sm text-ink-2">
                {t(`stickers.${sticker.id}.detail`)}
              </p>
              <div className="mt-auto flex items-end justify-between gap-2 border-t border-solid border-line pt-2">
                <span className="min-w-0 truncate text-xs text-muted">
                  {t(`stickers.${sticker.id}.rule`)}
                </span>
                <span className="flex-none text-xs font-bold text-muted">{t('card.series')}</span>
              </div>
            </>
          ) : null}
        </div>
        {!locked && rarity !== 'common' ? (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 tcg-foil" />
        ) : null}
        {!locked && rarity === 'ultra' ? (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 tcg-sparkle" />
        ) : null}
        {interactive ? (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 tcg-glare" />
        ) : null}
      </div>
    </div>
  );
}
