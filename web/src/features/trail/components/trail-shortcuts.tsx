import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { Icon } from '@/shared/ui/icon';

const shortcuts = [
  { key: 'documents', to: '/edital', icon: 'calendar', tone: 'bg-azul' },
  { key: 'progress', to: '/progresso', icon: 'bolt', tone: 'bg-brasa' },
  { key: 'album', to: '/album', icon: 'album', tone: 'bg-violet' },
  { key: 'community', to: '/comunidade', icon: 'chat', tone: 'bg-rosa' },
] as const;

export function TrailShortcuts() {
  const { t } = useTranslation('trail');
  return (
    <nav aria-label={t('shortcuts.label')} className="grid grid-cols-4 gap-2 md:hidden">
      {shortcuts.map((shortcut) => (
        <Link
          key={shortcut.key}
          to={shortcut.to}
          className="flex min-w-0 flex-col items-center gap-1.5 text-xs font-bold text-ink no-underline"
        >
          <span
            className={cn(
              'flex size-14 items-center justify-center rounded-20 text-ink outline-ink',
              shortcut.tone,
            )}
          >
            <Icon name={shortcut.icon} size={24} />
          </span>
          {t(`shortcuts.${shortcut.key}`)}
        </Link>
      ))}
    </nav>
  );
}
