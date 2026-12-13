import { refreshReuseWindowMs, rotatedWithinReuseWindow } from './refresh-reuse-window';

const rotatedAt = new Date('2026-10-19T12:00:00.000Z');

function after(milliseconds: number): Date {
  return new Date(rotatedAt.getTime() + milliseconds);
}

it('is 30 seconds long', () => {
  expect(refreshReuseWindowMs).toBe(30_000);
});

it('accepts a token rotated less than 30 seconds ago', () => {
  expect(rotatedWithinReuseWindow(rotatedAt, after(0))).toBe(true);
  expect(rotatedWithinReuseWindow(rotatedAt, after(29_999))).toBe(true);
});

it('rejects a token rotated 30 seconds ago or more', () => {
  expect(rotatedWithinReuseWindow(rotatedAt, after(30_000))).toBe(false);
  expect(rotatedWithinReuseWindow(rotatedAt, after(120_000))).toBe(false);
});

it('rejects a token without a rotation time', () => {
  expect(rotatedWithinReuseWindow(null, after(0))).toBe(false);
});
