import { createFileRoute } from '@tanstack/react-router';
import { AlbumPage } from '@/features/album';

export const Route = createFileRoute('/_app/album')({
  component: AlbumPage,
});
