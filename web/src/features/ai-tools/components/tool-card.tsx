import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';
import { IconTile } from '@/shared/ui/icon-tile';
import type { IconName } from '@/shared/ui/icon-registry';
import { CheckList } from './check-list';

export interface ToolCardProps {
  to?: '/ia/curriculo';
  icon: IconName;
  title: string;
  description: string;
  items: readonly string[];
  actionLabel: string;
  usage?: ReactNode;
  comingSoon?: boolean;
}

export function ToolCard({
  to,
  icon,
  title,
  description,
  items,
  actionLabel,
  usage,
  comingSoon = false,
}: ToolCardProps) {
  const { t } = useTranslation('aiTools');
  const available = !comingSoon && to !== undefined;
  return (
    <Card padding="lg">
      <IconTile icon={icon} tone="azulTint" size="lg" iconSize={30} className="size-15" />
      <h2 className="text-t2 font-extrabold">{title}</h2>
      <p className="text-lead text-ink-2">{description}</p>
      <CheckList items={items} className="mt-1 mb-1.5" />
      {comingSoon ? (
        <Chip tone="azul" className="self-start">
          {t('hub.comingSoon')}
        </Chip>
      ) : (
        usage
      )}
      {available ? (
        <Link to={to} className={cn(buttonVariants({ block: true }), 'mt-2.5')}>
          {actionLabel}
        </Link>
      ) : (
        <Button block disabled className="mt-2.5">
          {actionLabel}
        </Button>
      )}
    </Card>
  );
}
