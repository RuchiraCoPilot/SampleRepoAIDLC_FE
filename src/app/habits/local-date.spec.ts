import {
  isLocalDateKey,
  localDateKeyToDate,
  previousDateKey,
  shiftDateKey,
  toLocalDateKey,
} from './local-date';

describe('local date helpers', () => {
  it('formats a morning date as YYYY-MM-DD', () => {
    expect(toLocalDateKey(new Date(2026, 11, 18, 9, 0))).toBe('2026-12-18');
  });

  it('keeps 23:59 local time on the same day', () => {
    expect(toLocalDateKey(new Date(2026, 11, 18, 23, 59))).toBe('2026-12-18');
  });

  it('zero-pads a single-digit month and day', () => {
    expect(toLocalDateKey(new Date(2026, 0, 5, 12, 0))).toBe('2026-01-05');
  });

  it('reads the local year, month and day, never the UTC date', () => {
    const lateEvening = {
      getFullYear: () => 2026,
      getMonth: () => 11,
      getDate: () => 18,
      toISOString: () => '2026-12-19T04:00:00.000Z',
    } as unknown as Date;
    expect(toLocalDateKey(lateEvening)).toBe('2026-12-18');
  });

  it('turns a key back into local midnight of that day', () => {
    const date = localDateKeyToDate('2026-12-18');
    expect([date.getFullYear(), date.getMonth(), date.getDate(), date.getHours()]).toEqual([
      2026, 11, 18, 0,
    ]);
  });

  it('accepts only YYYY-MM-DD strings as date keys', () => {
    expect(isLocalDateKey('2026-12-18')).toBe(true);
    for (const bad of ['2026-1-8', '18-12-2026', '2026-12-18T00:00', '', 20261218, null]) {
      expect(isLocalDateKey(bad)).toBe(false);
    }
  });

  it.each([
    ['2026-12-18', '2026-12-17'],
    ['2026-12-01', '2026-11-30'],
    ['2027-01-01', '2026-12-31'],
    ['2028-03-01', '2028-02-29'],
    ['2026-03-01', '2026-02-28'],
    ['2026-03-08', '2026-03-07'], // US daylight-saving start
    ['2026-03-29', '2026-03-28'], // EU daylight-saving start
    ['2026-11-01', '2026-10-31'], // US daylight-saving end
    ['2026-10-25', '2026-10-24'], // EU daylight-saving end
  ])('gives %s the previous day %s', (key, expected) => {
    expect(previousDateKey(key)).toBe(expected);
  });

  it.each([
    ['2026-12-22', -83, '2026-09-30'],
    ['2026-12-22', 0, '2026-12-22'],
    ['2026-12-31', 1, '2027-01-01'],
    ['2028-03-01', -1, '2028-02-29'],
    ['2026-03-04', 7, '2026-03-11'],
    ['2026-03-07', 2, '2026-03-09'], // US daylight-saving start is 2026-03-08
    ['2026-03-28', 2, '2026-03-30'], // EU daylight-saving start is 2026-03-29
    ['2026-10-24', 2, '2026-10-26'], // EU daylight-saving end is 2026-10-25
    ['2026-10-31', 2, '2026-11-02'], // US daylight-saving end is 2026-11-01
  ])('shifts %s by %i days to %s', (key, days, expected) => {
    expect(shiftDateKey(key, days)).toBe(expected);
  });
});
