import { ShareStickerDialog } from '../components/share-sticker-dialog';
import { StickerReveal } from '../components/sticker-reveal';
import { StickerRevealMany } from '../components/sticker-reveal-many';
import { useStickerReveal } from '../hooks/use-sticker-reveal';

export function StickerRevealHost() {
  const reveal = useStickerReveal();
  return (
    <>
      {reveal.loading ? <span data-sticker-reveal-pending="" hidden /> : null}
      {reveal.pending.length > 1 ? (
        <StickerRevealMany stickers={reveal.pending} onDismiss={reveal.dismissAll} />
      ) : reveal.current ? (
        <StickerReveal
          key={reveal.current.id}
          sticker={reveal.current}
          remaining={reveal.remaining}
          onShare={reveal.share}
          onDismiss={reveal.dismiss}
        />
      ) : null}
      <ShareStickerDialog share={reveal.shareController} />
    </>
  );
}
