import { isLocalDateKey, localDateKeyToDate, toLocalDateKey } from './local-date';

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
});
