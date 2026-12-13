import { HeuristicEssayReviewer } from './heuristic-essay-reviewer';

const reviewer = new HeuristicEssayReviewer();
const input = { promptTitle: 'p', promptText: 'p' };

it('flags generic phrases, empty adjectives and a missing link to the Inteli', async () => {
  const text = [
    'Desde pequena sempre gostei de tecnologia e achei tudo incrível.',
    'Eu estudava muito e queria entrar numa faculdade inovadora.',
    'Quero mudar o mundo.',
  ].join(' ');
  const review = await reviewer.review({ ...input, text });
  const byKey = Object.fromEntries(review.criteria.map((item) => [item.key, item]));
  expect(byKey['tese']?.observations.map((item) => item.quote)).toEqual(
    expect.arrayContaining(['desde pequena', 'sempre gostei', 'faculdade inovadora']),
  );
  expect(byKey['evidencias']?.observations).toHaveLength(2);
  expect(byKey['coesao']?.observations).toHaveLength(1);
  expect(review.nextSteps.length).toBeLessThanOrEqual(3);
  expect(JSON.stringify(review)).not.toMatch(/nota \d/u);
});

it('recognizes a complete story arc with concrete evidence', async () => {
  const text = [
    'Em 2025 eu fui reprovado no vestibular.',
    'Porém não desisti e decidi montar um grupo de estudos com 12 colegas.',
    'Além disso, criei um site para organizar as aulas.',
    'Hoje percebi que aprender junto é o que me move, por isso escolhi o Inteli.',
  ].join(' ');
  const review = await reviewer.review({ ...input, text });
  expect(review.structure.every((move) => move.present)).toBe(true);
  const levels = Object.fromEntries(review.criteria.map((item) => [item.key, item.level]));
  expect(levels).toMatchObject({
    storytelling: 'forte',
    coesao: 'forte',
    evidencias: 'forte',
    tese: 'forte',
  });
});

it('points out very long sentences and lowercase starts', async () => {
  const long = `Uma ${Array.from({ length: 41 }, () => 'palavra').join(' ')}.`;
  const review = await reviewer.review({ ...input, text: `${long} depois disso nada.` });
  const grammar = review.criteria.find((item) => item.key === 'gramatica');
  expect(grammar?.observations).toHaveLength(2);
  expect(grammar?.level).toBe('em_desenvolvimento');
});
