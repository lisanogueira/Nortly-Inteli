import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import type { RankingEntry, RankingWeek, WeeklyRanking } from '../interfaces/ranking.interface';
import { weeklyRankingQueryOptions } from '../services/ranking.queries';

const collapsedSize = 6;
const podiumSize = 3;

export interface RankingView {
  ranking: WeeklyRanking;
  week: RankingWeek;
  rows: RankingEntry[];
  podium: RankingEntry[];
  rest: RankingEntry[];
  pinnedMe: RankingEntry | null;
  expanded: boolean;
  expandable: boolean;
  topSize: number;
  detailOpen: boolean;
  changeWeek: (week: RankingWeek) => void;
  toggleExpanded: () => void;
  openDetail: () => void;
  closeDetail: () => void;
}

export type RankingPageState =
  | { status: 'loading' }
  | { status: 'error'; retry: () => void }
  | { status: 'empty' }
  | { status: 'success'; view: RankingView };

export function useRankingPage(): RankingPageState {
  const [week, setWeek] = useState<RankingWeek>('current');
  const query = useQuery(weeklyRankingQueryOptions(week));
  const [expanded, setExpanded] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);

  if (query.isPending) return { status: 'loading' };
  if (query.isError) {
    return {
      status: 'error',
      retry: () => {
        void query.refetch();
      },
    };
  }
  const ranking = query.data;
  if (ranking.top.length === 0) return { status: 'empty' };

  const rows = expanded ? ranking.top : ranking.top.slice(0, collapsedSize);
  const meVisible = rows.some((row) => row.isMe);
  return {
    status: 'success',
    view: {
      ranking,
      week,
      rows,
      podium: rows.slice(0, podiumSize),
      rest: rows.slice(podiumSize),
      pinnedMe: meVisible ? null : ranking.me,
      expanded,
      expandable: ranking.top.length > collapsedSize,
      topSize: ranking.top.length,
      detailOpen,
      changeWeek: setWeek,
      toggleExpanded: () => {
        setExpanded((current) => !current);
      },
      openDetail: () => {
        setDetailOpen(true);
      },
      closeDetail: () => {
        setDetailOpen(false);
      },
    },
  };
}
