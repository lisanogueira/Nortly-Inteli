import type { EssayReview, Observation, StructureReview } from './review';

function normalize(value: string): string {
  return value
    .normalize('NFC')
    .replaceAll(/[“”"]/gu, '"')
    .replaceAll(/[‘’']/gu, "'")
    .replaceAll(/\s+/gu, ' ')
    .trim()
    .toLowerCase();
}

export function quotedIn(text: string, quote: string): boolean {
  const needle = normalize(quote);
  return needle.length >= 3 && normalize(text).includes(needle);
}

function groundedObservations(text: string, observations: Observation[]): Observation[] {
  return observations.filter((observation) => quotedIn(text, observation.quote));
}

function groundedStructure(text: string, move: StructureReview): StructureReview {
  if (move.quote === null || quotedIn(text, move.quote)) return move;
  return { ...move, quote: null };
}

export function groundReview(text: string, review: EssayReview): EssayReview {
  return {
    summary: review.summary,
    criteria: review.criteria.map((criterion) => ({
      ...criterion,
      observations: groundedObservations(text, criterion.observations),
    })),
    structure: review.structure.map((move) => groundedStructure(text, move)),
    nextSteps: review.nextSteps.slice(0, 3),
  };
}
