export const essayRange = { min: 450, max: 600, maxChars: 8000 };

export interface LiveStats {
  words: number;
  paragraphs: number;
  sentences: number;
  longSentences: number;
}

function countWords(text: string): number {
  return text.split(/\s+/u).filter((token) => /[\p{L}\p{N}]/u.test(token)).length;
}

export function liveStats(text: string): LiveStats {
  const sentenceList = text.split(/(?<=[.!?…])\s+/u).filter((sentence) => countWords(sentence) > 0);
  return {
    words: countWords(text),
    paragraphs: text.split(/\r?\n/u).filter((line) => line.trim().length > 0).length,
    sentences: sentenceList.length,
    longSentences: sentenceList.filter((sentence) => countWords(sentence) > 40).length,
  };
}

export type RangeStatus = 'short' | 'ok' | 'long';

export function rangeStatus(words: number): RangeStatus {
  if (words < essayRange.min) return 'short';
  if (words > essayRange.max) return 'long';
  return 'ok';
}
