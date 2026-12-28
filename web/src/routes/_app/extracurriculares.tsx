import { createFileRoute } from '@tanstack/react-router';
import { PortfolioPage } from '@/features/portfolio';

export const Route = createFileRoute('/_app/extracurriculares')({
  component: PortfolioPage,
});
