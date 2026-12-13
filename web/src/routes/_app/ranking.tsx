import { createFileRoute } from '@tanstack/react-router';
import { RankingPage } from '@/features/ranking';

export const Route = createFileRoute('/_app/ranking')({
  component: RankingPage,
});
