import { useTranslation } from 'react-i18next';
import { AppPage } from '@/features/shell';
import { StatePanel } from '@/shared/ui/state-panel';
import { AlbumProgressCard } from '../components/album-progress-card';
import { AlbumSkeleton } from '../components/album-skeleton';
import { ShareStickerDialog } from '../components/share-sticker-dialog';
import { StickerSection } from '../components/sticker-section';
import { StickerViewer } from '../components/sticker-viewer';
import { useAlbumPage } from '../hooks/use-album-page';

export function AlbumPage() {
  const { t } = useTranslation('album');
  const page = useAlbumPage();

  if (page.status === 'loading') {
    return (
      <AppPage kicker={t('kicker')} title={t('title')}>
        <AlbumSkeleton />
      </AppPage>
    );
  }
  if (page.status === 'error') {
    return (
      <AppPage kicker={t('kicker')} title={t('title')}>
        <StatePanel
          icon="offline"
          tone="erroTint"
          title={t('error.title')}
          description={t('error.body')}
          actionLabel={t('error.retry')}
          onAction={page.retry}
        />
      </AppPage>
    );
  }
  if (page.status === 'empty') {
    return (
      <AppPage kicker={t('kicker')} title={t('title')}>
        <StatePanel
          icon="album"
          tone="violetTint"
          title={t('empty.title')}
          description={t('empty.body')}
        />
      </AppPage>
    );
  }
  return (
    <AppPage kicker={t('kicker')} title={t('title')}>
      <div data-tour="album-progress">
        <AlbumProgressCard unlocked={page.album.unlockedCount} total={page.album.total} />
      </div>
      <div data-tour="album-stickers" className="flex flex-col gap-7 md:gap-10">
        {page.sections.map((section) => (
          <StickerSection
            key={section.group}
            group={section.group}
            stickers={section.stickers}
            onOpen={page.open}
          />
        ))}
      </div>
      <StickerViewer sticker={page.selected} onClose={page.close} onShare={page.startShare} />
      <ShareStickerDialog share={page.share} />
    </AppPage>
  );
}
