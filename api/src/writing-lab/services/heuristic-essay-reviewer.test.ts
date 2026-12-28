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
  });
  const thesis = review.criteria.find((item) => item.key === 'tese');
  expect(thesis?.observations.map((item) => item.comment)).toEqual([
    expect.stringContaining('palavras, e o edital pede de 450 a 600'),
  ]);
});

const prompt = {
  promptTitle: 'Colaboração e diversidade',
  promptText:
    'Aqui no Inteli, acreditamos que equipes diversas criam soluções melhores. Conte uma experiência em que você colaborou com pessoas muito diferentes de você.',
};

it('flags an essay that ignores the prompt and repeats a paragraph', async () => {
  const paragraph =
    'Eu sempre estudei matemática sozinho no meu quarto e gosto de resolver exercícios difíceis.';
  const text = [paragraph, 'Minha cidade é pequena e tranquila.', paragraph].join('\n\n');
  const review = await reviewer.review({ ...prompt, text });
  const coherence = review.criteria.find((item) => item.key === 'coerencia');
  expect(coherence?.observations.map((item) => item.comment)).toEqual([
    'Este parágrafo aparece mais de uma vez no texto.',
    expect.stringContaining('foge do tema'),
  ]);
  expect(review.nextSteps[0]).toBe(coherence?.observations[0]?.question);
});

it('counts common connectives and number words as cohesion and evidence', async () => {
  const text = [
    'Trabalhei vinte meses numa loja do shopping.',
    'Depois disso, mas sem largar o emprego, voltei a estudar à noite.',
    'Quando a gerente pediu ajuda, montei uma planilha para a equipe.',
    'Hoje percebi que colaborar com pessoas diferentes me ensinou a ouvir.',
  ].join(' ');
  const review = await reviewer.review({ ...prompt, text });
  const levels = Object.fromEntries(review.criteria.map((item) => [item.key, item.level]));
  expect(levels).toMatchObject({ coesao: 'forte', evidencias: 'forte', coerencia: 'forte' });
});

it('asks how a cultural reference connects to the story', async () => {
  const text = [
    'O filme "À Procura da Felicidade" mostra um pai que não desiste.',
    'A história se passa em São Francisco nos anos oitenta.',
  ].join(' ');
  const review = await reviewer.review({ ...input, text });
  const evidence = review.criteria.find((item) => item.key === 'evidencias');
  expect(evidence?.observations.map((item) => item.question)).toContain(
    'O que essa referência fez você pensar ou fazer de diferente?',
  );
});

it('points out very long sentences and lowercase starts', async () => {
  const long = `Uma ${Array.from({ length: 41 }, () => 'palavra').join(' ')}.`;
  const review = await reviewer.review({ ...input, text: `${long} depois disso nada.` });
  const grammar = review.criteria.find((item) => item.key === 'gramatica');
  expect(grammar?.observations).toHaveLength(2);
  expect(grammar?.level).toBe('em_desenvolvimento');
});
