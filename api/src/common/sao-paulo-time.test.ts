import {
  addDays,
  addMonths,
  atDayTime,
  dayKey,
  previousWeekRange,
  startOfDay,
  startOfMonth,
  timeKey,
  weekRange,
} from './sao-paulo-time';

describe('dayKey', () => {
  it('uses the Sao Paulo calendar day', () => {
    expect(dayKey(new Date('2026-10-21T02:30:00Z'))).toBe('2026-10-20');
    expect(dayKey(new Date('2026-10-21T03:00:00Z'))).toBe('2026-10-21');
    expect(dayKey(new Date('2026-10-21T12:00:00Z'))).toBe('2026-10-21');
  });
});

describe('addDays', () => {
  it('moves across month and year boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2026-10-21', 0)).toBe('2026-10-21');
  });
});

describe('startOfDay', () => {
  it('is midnight in Sao Paulo', () => {
    expect(startOfDay('2026-10-21')).toEqual(new Date('2026-10-21T03:00:00.000Z'));
  });

  it('follows historical daylight saving offsets', () => {
    expect(startOfDay('2018-12-01')).toEqual(new Date('2018-12-01T02:00:00.000Z'));
  });
});

describe('weekRange', () => {
  it('runs from Monday 00:00 to the next Monday, exclusive', () => {
    expect(weekRange(new Date('2026-10-21T15:00:00Z'))).toEqual({
      start: new Date('2026-10-19T03:00:00.000Z'),
      end: new Date('2026-10-26T03:00:00.000Z'),
    });
  });

  it('keeps Sunday 23:59 in Sao Paulo inside the week that ends', () => {
    expect(weekRange(new Date('2026-10-26T02:59:00Z')).start).toEqual(
      new Date('2026-10-19T03:00:00.000Z'),
    );
    expect(weekRange(new Date('2026-10-26T03:00:00Z')).start).toEqual(
      new Date('2026-10-26T03:00:00.000Z'),
    );
  });

  it('starts a Monday on that same Monday', () => {
    expect(weekRange(new Date('2026-10-19T03:00:00Z')).start).toEqual(
      new Date('2026-10-19T03:00:00.000Z'),
    );
  });
});

describe('previousWeekRange', () => {
  it('is the week right before the current one', () => {
    expect(previousWeekRange(new Date('2026-10-21T15:00:00Z'))).toEqual({
      start: new Date('2026-10-12T03:00:00.000Z'),
      end: new Date('2026-10-19T03:00:00.000Z'),
    });
  });
});

describe('timeKey', () => {
  it('formats the Sao Paulo wall clock as HH:MM', () => {
    expect(timeKey(new Date('2026-10-21T22:30:00Z'))).toBe('19:30');
    expect(timeKey(new Date('2026-10-21T03:00:00Z'))).toBe('00:00');
    expect(timeKey(new Date('2026-10-21T02:59:00Z'))).toBe('23:59');
  });
});

describe('atDayTime', () => {
  it('is the instant of a day and time in Sao Paulo', () => {
    expect(atDayTime('2026-10-21', '19:30')).toEqual(new Date('2026-10-21T22:30:00.000Z'));
    expect(atDayTime('2026-10-21', '00:00')).toEqual(startOfDay('2026-10-21'));
  });

  it('round-trips with timeKey and dayKey', () => {
    const at = atDayTime('2026-03-01', '23:45');
    expect(dayKey(at)).toBe('2026-03-01');
    expect(timeKey(at)).toBe('23:45');
  });
});

describe('addMonths', () => {
  it('clamps the day to the end of the target month, always from the anchor', () => {
    expect(addMonths(new Date('2026-01-31T18:00:00Z'), 1).toISOString()).toBe(
      '2026-02-28T18:00:00.000Z',
    );
    expect(addMonths(new Date('2026-01-31T18:00:00Z'), 2).toISOString()).toBe(
      '2026-03-31T18:00:00.000Z',
    );
  });

  it('crosses the year and keeps seconds and milliseconds', () => {
    expect(addMonths(new Date('2026-11-15T13:04:05.678Z'), 2).toISOString()).toBe(
      '2027-01-15T13:04:05.678Z',
    );
    const at = new Date('2026-10-21T15:00:01.234Z');
    expect(addMonths(at, 0)).toEqual(at);
  });

  it('uses the Sao Paulo wall clock day', () => {
    expect(addMonths(new Date('2026-11-01T01:00:00Z'), 1).toISOString()).toBe(
      '2026-12-01T01:00:00.000Z',
    );
  });
});

describe('startOfMonth', () => {
  it('is midnight of the first Sao Paulo day of the month', () => {
    expect(startOfMonth(new Date('2026-10-21T15:00:00Z'))).toEqual(
      new Date('2026-10-01T03:00:00.000Z'),
    );
    expect(startOfMonth(new Date('2026-11-01T02:59:00Z'))).toEqual(
      new Date('2026-10-01T03:00:00.000Z'),
    );
  });
});
