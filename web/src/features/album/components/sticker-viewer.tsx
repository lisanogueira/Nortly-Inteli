import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Chip } from '@/shared/ui/chip';
import { Icon } from '@/shared/ui/icon';
import type { Sticker } from '../interfaces/album.interface';
import { StickerCard } from './sticker-card';
import { StickerCtaLink } from './sticker-cta-link';
import { stickerCtas, stickerRarity } from './sticker-visuals';

export interface StickerViewerProps {
  sticker: Sticker | null;
  onClose: () => void;
  onShare: (sticker: Sticker) => void;
}

function openAsModal(element: HTMLDialogElement | null) {
  if (element && !element.open) element.showModal();
}

export function StickerViewer({ sticker, onClose, onShare }: StickerViewerProps) {
  const { t } = useTranslation('album');
  if (!sticker) return null;
  const title = t(`stickers.${sticker.id}.title`);
  return (
    <dialog
      ref={openAsModal}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="fixed inset-0 m-0 size-full max-h-none max-w-none border-0 bg-transparent p-0 text-ink backdrop:animate-fade backdrop:bg-stage"
    >
      <div className="relative box-border flex size-full items-center justify-center-safe overflow-y-auto p-6">
        <button
          type="button"
          tabIndex={-1}
          aria-label={t('dialog.close')}
          onClick={onClose}
          className="absolute inset-0 cursor-default border-0 bg-transparent p-0"
        />
        <div className="relative flex animate-card-rise flex-col items-center gap-8 lg:flex-row lg:items-center">
          <StickerCard sticker={sticker} size="lg" interactive className="w-[min(340px,78vw)]" />
          <div className="box-border flex w-[min(380px,90vw)] flex-col gap-4 rounded-28 bg-surface p-7 shadow-sheet">
            <div className="-mt-2 -mr-3 flex items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                <Chip tone="neutral">{t(`groups.${sticker.group}`)}</Chip>
                <Chip tone={stickerRarity[sticker.id] === 'ultra' ? 'brasa' : 'violet'} icon="star">
                  {t(`card.rarity.${stickerRarity[sticker.id]}`)}
                </Chip>
              </div>
              <button
                type="button"
                aria-label={t('dialog.close')}
                onClick={onClose}
                className="flex size-10 flex-none cursor-pointer items-center justify-center rounded-14 border-0 bg-transparent text-muted hover:bg-sunken"
              >
                <Icon name="close" size={20} />
              </button>
            </div>
            <h2 className="font-display text-t2 font-extrabold">{title}</h2>
            {sticker.unlocked ? (
              <>
                <Chip tone="teal" icon="check" className="self-start">
                  {t('dialog.unlocked')}
                </Chip>
                <p className="text-ink-2">{t('viewer.shareHint')}</p>
                <Button
                  block
                  onClick={() => {
                    onShare(sticker);
                  }}
                >
                  <Icon name="send" size={20} />
                  {t('viewer.share')}
                </Button>
              </>
            ) : (
              <>
                <div className="flex flex-col gap-0.5 rounded-16 bg-sunken px-4 py-3">
                  <span className="text-sm font-semibold text-muted">{t('dialog.howTo')}</span>
                  <span className="text-lab font-bold">{t(`stickers.${sticker.id}.rule`)}</span>
                </div>
                <StickerCtaLink cta={stickerCtas[sticker.id]} />
              </>
            )}
            <p className="text-xs text-muted">{t('progress.note')}</p>
          </div>
        </div>
      </div>
    </dialog>
  );
}
