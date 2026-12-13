import { groundReview, quotedIn } from './ground-review';
import type { EssayReview } from './review';

const text = 'Eu fui reprovado no Inteli.\nMas decidi “tentar de novo” no ano seguinte.';

it('matches quotes ignoring case, spacing and curly quotes', () => {
  expect(quotedIn(text, 'REPROVADO   no inteli')).toBe(true);
  expect(quotedIn(text, '"tentar de novo"')).toBe(true);
  expect(quotedIn(text, 'passei de primeira')).toBe(false);
  expect(quotedIn(text, 'eu')).toBe(false);
});

it('drops observations and structure quotes the text does not contain', () => {
  const review: EssayReview = {
    summary: 'ok',
    criteria: [
      {
        key: 'tese',
        level: 'atencao',
        observations: [
          { quote: 'fui reprovado', comment: 'c', question: 'q' },
          { quote: 'inventado pela IA', comment: 'c', question: 'q' },
        ],
      },
    ],
    structure: [
      { move: 'conflito', present: true, quote: 'fui reprovado' },
      { move: 'virada', present: true, quote: 'trecho que não existe' },
      { move: 'gancho', present: false, quote: null },
    ],
    nextSteps: ['a', 'b', 'c', 'd'],
  };
  const grounded = groundReview(text, review);
  expect(grounded.criteria[0]?.observations.map((item) => item.quote)).toEqual(['fui reprovado']);
  expect(grounded.structure.map((move) => move.quote)).toEqual(['fui reprovado', null, null]);
  expect(grounded.nextSteps).toEqual(['a', 'b', 'c']);
});
