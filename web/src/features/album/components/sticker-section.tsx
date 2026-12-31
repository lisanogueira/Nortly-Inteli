import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { Icon } from '@/shared/ui/icon';
import type { StickerGroup, Sticker, StickerId } from '../interfaces/album.interface';
import { StickerCard } from './sticker-card';
import { groupIcons, groupTones } from './sticker-visuals';

export interface StickerSectionProps {
  group: StickerGroup;
  stickers: Sticker[];
  onOpen: (stickerId: StickerId) => void;
}

export function StickerSection({ group, stickers, onOpen }: StickerSectionProps) {
  const { t } = useTranslation('album');
  const unlocked = stickers.filter((sticker) => sticker.unlocked).length;
  return (
    <section aria-label={t(`groups.${group}`)} className="flex flex-col gap-3 md:gap-4">
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className={cn(
            'flex size-10 items-center justify-center rounded-14 text-ink',
            groupTones[group].frame,
          )}
        >
          <Icon name={groupIcons[group]} size={20} />
        </span>
        <h2 className="text-t3 font-extrabold">{t(`groups.${group}`)}</h2>
        <span className="font-mono text-sm whitespace-nowrap text-muted">
          {t('progress.groupCount', { unlocked, total: stickers.length })}
        </span>
      </div>
      <ul className="m-0 grid list-none grid-cols-4 gap-2.5 p-0 md:grid-cols-[repeat(auto-fill,minmax(176px,1fr))] md:gap-5">
        {stickers.map((sticker) => {
          const title = t(`stickers.${sticker.id}.title`);
          return (
            <li key={sticker.id} className="relative">
              <button
                type="button"
                onClick={() => {
                  onOpen(sticker.id);
                }}
                aria-label={t(sticker.unlocked ? 'tile.unlockedLabel' : 'tile.lockedLabel', {
                  title,
                })}
                className={cn(
                  'block w-full cursor-pointer rounded-18 border-0 bg-transparent p-0 transition-transform duration-200 hover:-translate-y-1 focus-visible:-translate-y-1',
                  sticker.unlocked ? '' : 'opacity-80 grayscale hover:opacity-100',
                )}
              >
                <StickerCard sticker={sticker} interactive className="hidden md:block" />
                <StickerCard sticker={sticker} size="xs" className="md:hidden" />
                <span className="mt-1.5 line-clamp-2 block text-center text-xs font-bold text-ink-2 md:hidden">
                  {title}
                </span>
              </button>
              {sticker.isNew ? (
                <span className="pointer-events-none absolute -top-2.5 -right-2.5 z-10 rounded-full bg-brasa px-3 py-1 text-xs font-extrabold text-ink shadow-toast">
                  {t('tile.new')}
                </span>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
