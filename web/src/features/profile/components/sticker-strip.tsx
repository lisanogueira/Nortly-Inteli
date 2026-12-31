import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { StickerCard, unlockedSticker } from '@/features/album';
import type { StickerShelf } from '../interfaces/profile.interface';

export interface StickerStripProps {
  shelf: StickerShelf;
}

export function StickerStrip({ shelf }: StickerStripProps) {
  const { t } = useTranslation('profile');
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between">
        <h3 className="text-lab font-bold">{t('stickers.title')}</h3>
        <Link to="/album" className="font-bold text-teal-deep no-underline">
          {t('stickers.album', { count: shelf.unlocked.length, total: shelf.total })}
        </Link>
      </div>
      <ul className="m-0 flex list-none flex-wrap gap-3 p-0">
        {shelf.unlocked.map((sticker) => (
          <li key={sticker.id} className="w-[72px]">
            <StickerCard sticker={unlockedSticker(sticker.id)} size="xs" interactive />
          </li>
        ))}
      </ul>
    </div>
  );
}
