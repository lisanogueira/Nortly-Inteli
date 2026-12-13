import { evolutionPoints, lastChanges, type VersionFacts } from './evolution';
import type { EssayReview } from './review';

function review(levels: Record<string, 'forte' | 'em_desenvolvimento' | 'atencao'>): EssayReview {
  return {
    summary: '',
    criteria: Object.entries(levels).map(([key, level]) => ({
      key: key as 'tese',
      level,
      observations: [],
    })),
    structure: [],
    nextSteps: [],
  };
}

function version(number: number, essayReview: EssayReview | null): VersionFacts {
  return {
    number,
    text: 't',
    wordCount: number * 100,
    review: essayReview,
    createdAt: new Date(Date.UTC(2026, 11, number)),
    reviewedAt: null,
  };
}

it('maps each version to its criterion levels', () => {
  const points = evolutionPoints([version(1, null), version(2, review({ tese: 'forte' }))]);
  expect(points).toEqual([
    { number: 1, wordCount: 100, createdAt: '2026-12-01T00:00:00.000Z', levels: {} },
    { number: 2, wordCount: 200, createdAt: '2026-12-02T00:00:00.000Z', levels: { tese: 'forte' } },
  ]);
});

it('compares the last two reviewed versions', () => {
  const points = evolutionPoints([
    version(1, review({ tese: 'atencao', coesao: 'forte', gramatica: 'forte' })),
    version(2, null),
    version(
      3,
      review({
        tese: 'em_desenvolvimento',
        coesao: 'atencao',
        gramatica: 'forte',
        evidencias: 'forte',
      }),
    ),
  ]);
  expect(lastChanges(points)).toEqual([
    { key: 'tese', from: 'atencao', to: 'em_desenvolvimento', direction: 'melhorou' },
    { key: 'coesao', from: 'forte', to: 'atencao', direction: 'piorou' },
    { key: 'gramatica', from: 'forte', to: 'forte', direction: 'manteve' },
  ]);
});

it('has no changes with fewer than two reviews', () => {
  expect(lastChanges(evolutionPoints([version(1, review({ tese: 'forte' }))]))).toEqual([]);
});
