import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import type { ShareStickerController } from '../hooks/use-share-sticker';
import { StickerCard } from './sticker-card';
import { unlockedSticker } from './sticker-visuals';

export interface ShareStickerDialogProps {
  share: ShareStickerController;
}

export function ShareStickerDialog({ share }: ShareStickerDialogProps) {
  const { t } = useTranslation('album');
  if (!share.stickerId) return null;
  const fieldId = `share-${share.stickerId}`;
  return (
    <Dialog open title={t('share.title')} description={t('share.body')} onClose={share.close}>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          share.submit();
        }}
        className="flex flex-col gap-4"
      >
        <div className="flex items-start gap-4">
          <StickerCard sticker={unlockedSticker(share.stickerId)} className="w-[118px] flex-none" />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <label htmlFor={fieldId} className="text-lab font-bold">
              {t('share.label')}
            </label>
            <textarea
              id={fieldId}
              rows={5}
              aria-invalid={share.error ? true : undefined}
              className="box-border w-full resize-none rounded-16 border-2 border-solid border-control bg-surface p-3 font-sans text-body text-ink focus:border-focus focus:outline-none"
              {...share.field}
            />
            {share.error ? (
              <span role="alert" className="text-sm font-semibold text-erro-deep">
                {share.error}
              </span>
            ) : null}
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={share.close}>
            {t('share.cancel')}
          </Button>
          <Button type="submit" loading={share.sharing}>
            {t('share.submit')}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
