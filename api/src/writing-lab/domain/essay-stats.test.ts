import { essayStats, paragraphs, sentences, words } from './essay-stats';

it('counts words ignoring punctuation-only tokens', () => {
  expect(words('Olá — mundo , 2027!')).toEqual(['Olá', 'mundo', '2027!']);
});

it('splits paragraphs on line breaks and drops blank ones', () => {
  expect(paragraphs('Primeiro.\n\nSegundo.\n   \nTerceiro.')).toEqual([
    'Primeiro.',
    'Segundo.',
    'Terceiro.',
  ]);
});

it('splits sentences after final punctuation', () => {
  expect(sentences('Eu caí. Levantei! E agora? ...')).toEqual(['Eu caí.', 'Levantei!', 'E agora?']);
});

it('summarizes the text against the edital limits', () => {
  const long = `${Array.from({ length: 45 }, () => 'palavra').join(' ')}.`;
  const stats = essayStats(`Curta frase aqui.\n\n${long}`);
  expect(stats).toEqual({
    wordCount: 48,
    paragraphCount: 2,
    sentenceCount: 2,
    averageSentenceWords: 24,
    longSentences: 1,
    withinLimit: false,
  });
});

it('reports zero averages for empty text', () => {
  expect(essayStats('   ').averageSentenceWords).toBe(0);
});

it('accepts a text inside the 450 to 600 word range', () => {
  expect(essayStats(Array.from({ length: 500 }, () => 'ok').join(' ')).withinLimit).toBe(true);
});
