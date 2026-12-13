import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { formatXp } from '@/shared/lib/format';
import { Avatar } from '@/shared/ui/avatar';
import { Card } from '@/shared/ui/card';
import type { RankingEntry } from '../interfaces/ranking.interface';

const rowClass = 'flex min-h-16 items-center gap-3.5 px-3.5';

function RowContent({ entry, name }: { entry: RankingEntry; name: string }) {
  return (
    <>
      <span className="w-[30px] font-mono text-body">{entry.position}</span>
      <Avatar name={entry.nickname} tone={entry.isMe ? 'teal' : 'neutral'} />
      <span className="min-w-0 flex-1 truncate text-lab font-bold">{name}</span>
      <span className="font-mono text-body">{formatXp(entry.xp)}</span>
    </>
  );
}

function MeRow({ entry, onOpenDetail }: { entry: RankingEntry; onOpenDetail: () => void }) {
  const { t } = useTranslation('ranking');
  return (
    <li>
      <button
        type="button"
        onClick={onOpenDetail}
        aria-label={t('list.openDetail', { position: entry.position, xp: formatXp(entry.xp) })}
        className={cn(
          rowClass,
          'w-full cursor-pointer rounded-18 border-0 bg-teal-tint text-left text-ink',
        )}
      >
        <RowContent entry={entry} name={t('list.you')} />
      </button>
    </li>
  );
}

export interface RankingListProps {
  rows: RankingEntry[];
  pinnedMe: RankingEntry | null;
  onOpenDetail: () => void;
}

export function RankingList({ rows, pinnedMe, onOpenDetail }: RankingListProps) {
  const { t } = useTranslation('ranking');
  if (rows.length === 0 && !pinnedMe) return null;
  return (
    <Card padding="none" className="gap-0.5 px-7 py-5">
      <ol aria-label={t('list.label')} className="m-0 flex list-none flex-col gap-0.5 p-0">
        {rows.map((entry) =>
          entry.isMe ? (
            <MeRow key={entry.position} entry={entry} onOpenDetail={onOpenDetail} />
          ) : (
            <li
              key={entry.position}
              className={cn(rowClass, 'border-t border-solid border-line first:border-t-0')}
            >
              <RowContent entry={entry} name={entry.nickname} />
            </li>
          ),
        )}
        {pinnedMe ? <MeRow entry={pinnedMe} onOpenDetail={onOpenDetail} /> : null}
      </ol>
    </Card>
  );
}
