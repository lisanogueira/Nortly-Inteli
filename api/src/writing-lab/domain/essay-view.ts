import type { EssayPrompt } from './essay-prompts';
import { essayStats, type EssayStats } from './essay-stats';
import {
  evolutionPoints,
  lastChanges,
  type CriterionChange,
  type EvolutionPoint,
  type VersionFacts,
} from './evolution';
import type { EssayReview } from './review';

export interface EssayFacts {
  id: string;
  title: string;
}

export interface EssayVersionView {
  number: number;
  text: string;
  stats: EssayStats;
  review: EssayReview | null;
  createdAt: string;
  reviewedAt: string | null;
}

export interface EssayView {
  id: string;
  title: string;
  prompt: EssayPrompt;
  versions: EssayVersionView[];
  evolution: EvolutionPoint[];
  lastChanges: CriterionChange[];
  disclaimer: string;
}

export const reviewDisclaimer =
  'Esta revisão é um apoio de estudo. Ela mostra sinais no seu texto com trechos como evidência, mas não é nem prevê a nota oficial do Inteli.';

function versionView(version: VersionFacts): EssayVersionView {
  return {
    number: version.number,
    text: version.text,
    stats: essayStats(version.text),
    review: version.review,
    createdAt: version.createdAt.toISOString(),
    reviewedAt: version.reviewedAt?.toISOString() ?? null,
  };
}

export function essayView(
  essay: EssayFacts,
  prompt: EssayPrompt,
  versions: VersionFacts[],
): EssayView {
  const evolution = evolutionPoints(versions);
  return {
    id: essay.id,
    title: essay.title,
    prompt,
    versions: versions.map(versionView),
    evolution,
    lastChanges: lastChanges(evolution),
    disclaimer: reviewDisclaimer,
  };
}
