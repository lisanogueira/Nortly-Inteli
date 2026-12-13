import { levelFor } from './level';

it('starts at level 1 with 100 xp to go', () => {
  expect(levelFor(0)).toEqual({ level: 1, progressPercent: 0, toNextLevel: 100 });
});

it('raises each level step by 50 xp', () => {
  expect(levelFor(100)).toEqual({ level: 2, progressPercent: 0, toNextLevel: 150 });
  expect(levelFor(250)).toEqual({ level: 3, progressPercent: 0, toNextLevel: 200 });
  expect(levelFor(1240)).toEqual({ level: 6, progressPercent: 69, toNextLevel: 110 });
});

it('stays on the lower level one xp before the threshold', () => {
  expect(levelFor(99)).toMatchObject({ level: 1, toNextLevel: 1 });
});

it('never shows a full bar before the level changes', () => {
  expect(levelFor(449)).toEqual({ level: 3, progressPercent: 99, toNextLevel: 1 });
});
