import { testDiscovery } from '../../../test/catalog-data';
import { suggestCareers } from './suggest-careers';

const published = ['eixo-prova', 'eixo-perfil'];

it('ranks careers by weight and keeps the labels that weigh at least two', () => {
  const suggestions = suggestCareers(testDiscovery, published, [
    { questionId: 'd1', optionId: 'd1-a' },
    { questionId: 'd2', optionId: 'd2-b' },
  ]);
  expect(suggestions).toEqual([
    { careerId: 'eixo-prova', reasons: ['Opção d1-a', 'Opção d2-b'] },
    { careerId: 'eixo-perfil', reasons: [] },
  ]);
});

it('suggests the first two published careers without answers', () => {
  expect(suggestCareers(testDiscovery, published, [])).toEqual([
    { careerId: 'eixo-prova', reasons: [] },
    { careerId: 'eixo-perfil', reasons: [] },
  ]);
});

it('never suggests an unpublished career', () => {
  const suggestions = suggestCareers(testDiscovery, published, [
    { questionId: 'd1', optionId: 'd1-b' },
  ]);
  expect(suggestions.map((s) => s.careerId)).toEqual(['eixo-prova', 'eixo-perfil']);
});

it('ignores unknown questions and options', () => {
  const suggestions = suggestCareers(testDiscovery, published, [
    { questionId: 'nope', optionId: 'd1-a' },
    { questionId: 'd1', optionId: 'nope' },
  ]);
  expect(suggestions.every((s) => s.reasons.length === 0)).toBe(true);
});

it('breaks ties by the published order', () => {
  const suggestions = suggestCareers(testDiscovery, ['eixo-perfil', 'eixo-prova'], []);
  expect(suggestions.map((s) => s.careerId)).toEqual(['eixo-perfil', 'eixo-prova']);
});

it('caps the list at three careers and the reasons at two', () => {
  const wide = [
    {
      id: 'q',
      prompt: 'q',
      options: [
        { id: 'a', label: 'A', weights: { one: 2, two: 2, three: 2, four: 2 } },
        { id: 'b', label: 'B', weights: { one: 2 } },
        { id: 'c', label: 'C', weights: { one: 2 } },
      ],
    },
  ];
  const suggestions = suggestCareers(
    wide,
    ['one', 'two', 'three', 'four'],
    [{ questionId: 'q', optionId: 'a' }],
  );
  expect(suggestions).toHaveLength(3);
  const many = suggestCareers(
    wide,
    ['one'],
    [
      { questionId: 'q', optionId: 'a' },
      { questionId: 'q', optionId: 'b' },
      { questionId: 'q', optionId: 'c' },
    ],
  );
  expect(many[0]?.reasons).toEqual(['A', 'B']);
});
