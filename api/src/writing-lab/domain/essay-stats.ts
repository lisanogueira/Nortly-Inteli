export const essayLimits = { minWords: 450, maxWords: 600, maxChars: 8_000, longSentence: 40 };

export interface EssayStats {
  wordCount: number;
  paragraphCount: number;
  sentenceCount: number;
  averageSentenceWords: number;
  longSentences: number;
  withinLimit: boolean;
}

export function words(text: string): string[] {
  return text.split(/\s+/u).filter((token) => /[\p{L}\p{N}]/u.test(token));
}

export function paragraphs(text: string): string[] {
  return text
    .split(/\n\s*\n|\r?\n/u)
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph.length > 0);
}

export function sentences(text: string): string[] {
  return text
    .split(/(?<=[.!?…])\s+/u)
    .map((sentence) => sentence.trim())
    .filter((sentence) => words(sentence).length > 0);
}

export function essayStats(text: string): EssayStats {
  const wordCount = words(text).length;
  const allSentences = sentences(text);
  const lengths = allSentences.map((sentence) => words(sentence).length);
  const total = lengths.reduce((sum, length) => sum + length, 0);
  return {
    wordCount,
    paragraphCount: paragraphs(text).length,
    sentenceCount: allSentences.length,
    averageSentenceWords: allSentences.length === 0 ? 0 : Math.round(total / allSentences.length),
    longSentences: lengths.filter((length) => length > essayLimits.longSentence).length,
    withinLimit: wordCount >= essayLimits.minWords && wordCount <= essayLimits.maxWords,
  };
}
