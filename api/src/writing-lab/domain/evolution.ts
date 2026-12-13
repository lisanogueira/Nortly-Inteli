import type { CriterionKey, CriterionLevel, EssayReview } from './review';

export interface VersionFacts {
  number: number;
  text: string;
  wordCount: number;
  review: EssayReview | null;
  createdAt: Date;
  reviewedAt: Date | null;
}

export interface EvolutionPoint {
  number: number;
  wordCount: number;
  createdAt: string;
  levels: Partial<Record<CriterionKey, CriterionLevel>>;
}

export interface CriterionChange {
  key: CriterionKey;
  from: CriterionLevel;
  to: CriterionLevel;
  direction: 'melhorou' | 'piorou' | 'manteve';
}

const rank: Record<CriterionLevel, number> = { atencao: 0, em_desenvolvimento: 1, forte: 2 };

export function evolutionPoints(versions: VersionFacts[]): EvolutionPoint[] {
  return versions.map((version) => ({
    number: version.number,
    wordCount: version.wordCount,
    createdAt: version.createdAt.toISOString(),
    levels: Object.fromEntries(
      (version.review?.criteria ?? []).map((criterion) => [criterion.key, criterion.level]),
    ),
  }));
}

export function lastChanges(points: EvolutionPoint[]): CriterionChange[] {
  const reviewed = points.filter((point) => Object.keys(point.levels).length > 0);
  const previous = reviewed.at(-2);
  const current = reviewed.at(-1);
  if (!previous || !current) return [];
  const changes: CriterionChange[] = [];
  for (const [key, to] of Object.entries(current.levels) as [CriterionKey, CriterionLevel][]) {
    const from = previous.levels[key];
    if (!from) continue;
    const delta = rank[to] - rank[from];
    changes.push({
      key,
      from,
      to,
      direction: delta > 0 ? 'melhorou' : delta < 0 ? 'piorou' : 'manteve',
    });
  }
  return changes;
}
