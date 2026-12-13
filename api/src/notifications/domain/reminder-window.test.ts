import { inStreakRiskWindow, reminderWindow } from './reminder-window';

it('builds the window ending at the current minute', () => {
  expect(reminderWindow(new Date('2026-10-21T22:35:00Z'), 10)).toEqual({
    day: '2026-10-21',
    from: '19:25',
    to: '19:35',
  });
});

it('does not cross midnight backwards', () => {
  expect(reminderWindow(new Date('2026-10-21T03:04:00Z'), 10)).toEqual({
    day: '2026-10-21',
    from: '00:00',
    to: '00:04',
  });
});

it('matches the streak risk window edges', () => {
  const at = (time: string) => new Date(`2026-10-21T${time}:00Z`);
  expect(inStreakRiskWindow(at('00:29'), '21:30', 10)).toBe(false);
  expect(inStreakRiskWindow(at('00:30'), '21:30', 10)).toBe(true);
  expect(inStreakRiskWindow(at('00:39'), '21:30', 10)).toBe(true);
  expect(inStreakRiskWindow(at('00:40'), '21:30', 10)).toBe(false);
});
