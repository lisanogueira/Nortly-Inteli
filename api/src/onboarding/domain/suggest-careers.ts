export interface DiscoveryOptionFact {
  id: string;
  label: string;
  weights: Readonly<Record<string, number>>;
}

export interface DiscoveryQuestionFact {
  id: string;
  options: readonly DiscoveryOptionFact[];
}

export interface DiscoveryAnswer {
  questionId: string;
  optionId: string;
}

export interface CareerSuggestion {
  careerId: string;
  reasons: string[];
}

const minSuggestions = 2;
const maxSuggestions = 3;
const maxReasons = 2;
const strongWeight = 2;

interface Tally {
  careerId: string;
  score: number;
  reasons: string[];
}

export function suggestCareers(
  questions: readonly DiscoveryQuestionFact[],
  publishedCareerIds: readonly string[],
  answers: readonly DiscoveryAnswer[],
): CareerSuggestion[] {
  const tallies = new Map<string, Tally>(
    publishedCareerIds.map((careerId) => [careerId, { careerId, score: 0, reasons: [] }]),
  );
  for (const answer of answers) {
    const question = questions.find((candidate) => candidate.id === answer.questionId);
    const picked = question?.options.find((candidate) => candidate.id === answer.optionId);
    if (!picked) continue;
    for (const [careerId, weight] of Object.entries(picked.weights)) {
      const tally = tallies.get(careerId);
      if (!tally) continue;
      tally.score += weight;
      if (weight >= strongWeight) tally.reasons.push(picked.label);
    }
  }
  const ranked = [...tallies.values()].sort((left, right) => right.score - left.score);
  const scored = ranked.filter((tally) => tally.score > 0).length;
  const count = Math.min(maxSuggestions, Math.max(minSuggestions, scored));
  return ranked.slice(0, count).map((tally) => ({
    careerId: tally.careerId,
    reasons: tally.reasons.slice(0, maxReasons),
  }));
}
