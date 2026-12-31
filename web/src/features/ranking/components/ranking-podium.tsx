import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { formatXp } from '@/shared/lib/format';
import { Avatar } from '@/shared/ui/avatar';
import type { RankingEntry } from '../interfaces/ranking.interface';

const placeClass: Record<number, string> = {
  1: 'h-[260px] bg-brasa',
  2: 'h-[210px] bg-surface',
  3: 'h-[210px] bg-surface',
};

const displayOrder = [2, 1, 3];

function PodiumCard({ entry, name }: { entry: RankingEntry; name: string }) {
  const { t } = useTranslation('ranking');
  const leader = entry.position === 1;
  return (
    <li
      className={cn(
        'box-border flex min-w-0 flex-1 flex-col items-center justify-end gap-1.5 rounded-28 px-2 py-6 text-center text-ink sm:px-6',
        placeClass[entry.position],
      )}
    >
      <Avatar name={entry.nickname} tone="neutral" className={leader ? 'bg-surface' : ''} />
      <span className="max-w-full truncate font-display text-[20px] leading-[30px] font-extrabold sm:text-[26px]">
        {name}
      </span>
      <span className="font-mono text-body whitespace-nowrap">{formatXp(entry.xp)}</span>
      <span className="text-sm font-bold">{t('podium.place', { position: entry.position })}</span>
    </li>
  );
}

export interface RankingPodiumProps {
  entries: RankingEntry[];
}

export function RankingPodium({ entries }: RankingPodiumProps) {
  const { t } = useTranslation('ranking');
  const ordered = displayOrder.flatMap((position) =>
    entries.filter((entry) => entry.position === position),
  );
  return (
    <ol
      aria-label={t('podium.label')}
      className="m-0 flex flex-none list-none items-end gap-3 p-0 sm:gap-5"
    >
      {ordered.map((entry) => (
        <PodiumCard
          key={entry.position}
          entry={entry}
          name={entry.isMe ? t('list.you') : entry.nickname}
        />
      ))}
    </ol>
  );
}
