import { focusEndsAt, listStatus, roomEndsAt, roomLabel, roomPhase } from './room-schedule';

const start = new Date('2026-10-21T22:00:00Z');

describe('roomPhase', () => {
  it('is scheduled before the start', () => {
    expect(roomPhase(start, new Date('2026-10-21T21:59:00Z'), 120)).toBe('scheduled');
  });

  it('is live from the start until the live window closes', () => {
    expect(roomPhase(start, start, 120)).toBe('live');
    expect(roomPhase(start, new Date('2026-10-21T23:59:59Z'), 120)).toBe('live');
  });

  it('is ended once the live window is over', () => {
    expect(roomPhase(start, new Date('2026-10-22T00:00:00Z'), 120)).toBe('ended');
  });
});

it('ends after the live window', () => {
  expect(roomEndsAt(start, 120)).toEqual(new Date('2026-10-22T00:00:00Z'));
});

describe('focusEndsAt', () => {
  it('is the first focus block before the start', () => {
    expect(focusEndsAt(start, 25, new Date('2026-10-21T21:00:00Z'), 120)).toEqual(
      new Date('2026-10-21T22:25:00Z'),
    );
  });

  it('is the end of the current focus block while live', () => {
    expect(focusEndsAt(start, 25, start, 120)).toEqual(new Date('2026-10-21T22:25:00Z'));
    expect(focusEndsAt(start, 25, new Date('2026-10-21T22:30:00Z'), 120)).toEqual(
      new Date('2026-10-21T22:50:00Z'),
    );
  });

  it('never goes past the end of the room', () => {
    expect(focusEndsAt(start, 50, new Date('2026-10-21T23:45:00Z'), 120)).toEqual(
      new Date('2026-10-22T00:00:00Z'),
    );
  });
});

describe('roomLabel', () => {
  it('labels an evening room of today', () => {
    expect(roomLabel(start, new Date('2026-10-21T15:00:00Z'))).toEqual({
      day: 'today',
      time: '19h00',
      slot: 'tonight',
    });
  });

  it('labels a live room as now', () => {
    expect(roomLabel(start, new Date('2026-10-21T22:10:00Z'))).toEqual({
      day: 'today',
      time: '19h00',
      slot: 'now',
    });
  });

  it('labels a room of tomorrow', () => {
    expect(roomLabel(start, new Date('2026-10-20T15:00:00Z'))).toMatchObject({
      day: 'tomorrow',
      slot: 'tomorrow',
    });
  });
});

describe('listStatus', () => {
  it('is scheduled before the start', () => {
    expect(listStatus('scheduled', 0, 8, false)).toBe('scheduled');
  });

  it('is full for outsiders when the room has no seats left', () => {
    expect(listStatus('live', 8, 8, false)).toBe('full');
  });

  it('stays live for people already inside', () => {
    expect(listStatus('live', 8, 8, true)).toBe('live');
    expect(listStatus('live', 3, 8, false)).toBe('live');
  });
});
