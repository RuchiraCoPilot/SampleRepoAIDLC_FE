import {
  checkToday,
  countStreak,
  EMPTY_STREAK,
  HabitStreak,
  refreshForToday,
  uncheckToday,
} from './streak';

const TODAY = '2026-12-18';

function streakOf(
  current: number,
  longest: number,
  lastDate: string | null,
  beforeLast: HabitStreak['beforeLast'] = null,
): HabitStreak {
  return { current, longest, lastDate, beforeLast };
}

describe('checkToday', () => {
  it('starts at 1 and 1 from an empty streak, remembering the empty numbers', () => {
    expect(checkToday(EMPTY_STREAK, TODAY)).toEqual(
      streakOf(1, 1, TODAY, { current: 0, longest: 0, lastDate: null }),
    );
  });

  it('adds one when the last tick was yesterday and raises the longest when passed (AC5)', () => {
    expect(checkToday(streakOf(2, 2, '2026-12-17'), TODAY)).toEqual(
      streakOf(3, 3, TODAY, { current: 2, longest: 2, lastDate: '2026-12-17' }),
    );
  });

  it('keeps a longer longest streak', () => {
    const result = checkToday(streakOf(2, 5, '2026-12-17'), TODAY);
    expect([result.current, result.longest]).toEqual([3, 5]);
  });

  it('starts again at 1 after a lapse and keeps the longest', () => {
    expect(checkToday(streakOf(0, 4, '2026-12-10'), TODAY)).toEqual(
      streakOf(1, 4, TODAY, { current: 0, longest: 4, lastDate: '2026-12-10' }),
    );
  });

  it('saves only the three snapshot fields, not the old beforeLast', () => {
    const old = streakOf(2, 2, '2026-12-17', { current: 1, longest: 1, lastDate: '2026-12-16' });
    expect(checkToday(old, TODAY).beforeLast).toEqual({
      current: 2,
      longest: 2,
      lastDate: '2026-12-17',
    });
  });

  it.each([
    ['2026-11-30', '2026-12-01'],
    ['2026-12-31', '2027-01-01'],
    ['2028-02-29', '2028-03-01'],
  ])('keeps counting across the day change %s to %s (AC7)', (lastDate, today) => {
    expect(checkToday(streakOf(2, 2, lastDate), today).current).toBe(3);
  });

  it('changes nothing when today is already the last ticked day', () => {
    const once = checkToday(EMPTY_STREAK, TODAY);
    expect(checkToday(once, TODAY)).toBe(once);
  });
});

describe('uncheckToday', () => {
  it('restores the exact numbers from before today’s tick', () => {
    const before = streakOf(2, 5, '2026-12-17');
    expect(uncheckToday(checkToday(before, TODAY), TODAY)).toEqual(before);
  });

  it('lowers the longest streak back when today’s tick had raised it', () => {
    const before = streakOf(4, 4, '2026-12-17');
    const ticked = checkToday(before, TODAY);
    expect(ticked.longest).toBe(5);
    expect(uncheckToday(ticked, TODAY).longest).toBe(4);
  });

  it('does nothing when today is not the last ticked day', () => {
    const streak = streakOf(2, 2, '2026-12-17');
    expect(uncheckToday(streak, TODAY)).toBe(streak);
  });

  it('falls back to current 0 and the same longest when nothing was saved before', () => {
    expect(uncheckToday(streakOf(1, 3, TODAY), TODAY)).toEqual(streakOf(0, 3, null));
  });
});

describe('refreshForToday', () => {
  it.each([
    ['today', TODAY],
    ['yesterday', '2026-12-17'],
  ])('keeps the current streak when the last tick was %s (AC2)', (_label, lastDate) => {
    const streak = streakOf(3, 5, lastDate);
    expect(refreshForToday(streak, TODAY)).toBe(streak);
  });

  it('sets current to 0 and keeps everything else when the last tick was two days ago (AC3)', () => {
    expect(refreshForToday(streakOf(3, 5, '2026-12-16'), TODAY)).toEqual(
      streakOf(0, 5, '2026-12-16'),
    );
  });

  it('sets current to 0 when the last tick is in the future (clock moved back)', () => {
    expect(refreshForToday(streakOf(3, 3, '2026-12-25'), TODAY).current).toBe(0);
  });

  it('leaves an empty streak at 0 and 0', () => {
    expect(refreshForToday(EMPTY_STREAK, TODAY)).toEqual(EMPTY_STREAK);
  });
});

describe('countStreak', () => {
  it('counts today, yesterday and the day before, but not the day before that (AC1)', () => {
    const dates = ['2026-12-14', '2026-12-16', '2026-12-17', TODAY];
    expect(countStreak(dates, TODAY)).toEqual(
      streakOf(3, 3, TODAY, { current: 2, longest: 2, lastDate: '2026-12-17' }),
    );
  });

  it('counts a run ending yesterday when today is not ticked (AC2)', () => {
    expect(countStreak(['2026-12-16', '2026-12-17'], TODAY)).toEqual(
      streakOf(2, 2, '2026-12-17', { current: 0, longest: 1, lastDate: '2026-12-16' }),
    );
  });

  it('gives current 0 but keeps the longest when the last tick was two days ago (AC3)', () => {
    expect(countStreak(['2026-12-15', '2026-12-16'], TODAY)).toEqual(
      streakOf(0, 2, '2026-12-16', { current: 0, longest: 1, lastDate: '2026-12-15' }),
    );
  });

  it('gives 0 and 0 with no dates (AC4)', () => {
    expect(countStreak([], TODAY)).toEqual(EMPTY_STREAK);
  });

  it('keeps a longer earlier run as the longest (AC6)', () => {
    const lastMonth = ['2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13', '2026-11-14'];
    const result = countStreak([...lastMonth, '2026-12-17', TODAY], TODAY);
    expect([result.current, result.longest]).toEqual([2, 5]);
  });

  it.each([
    ['a month end', ['2026-11-29', '2026-11-30', '2026-12-01'], '2026-12-01', 3],
    ['a year end', ['2026-12-31', '2027-01-01'], '2027-01-01', 2],
    ['a leap day', ['2028-02-28', '2028-02-29', '2028-03-01'], '2028-03-01', 3],
  ])('counts a run across %s (AC7)', (_label, dates, today, expected) => {
    expect(countStreak(dates, today).current).toBe(expected);
  });

  it('ignores future dates and duplicates', () => {
    const result = countStreak(['2026-12-17', '2026-12-17', TODAY, '2026-12-19'], TODAY);
    expect([result.current, result.longest, result.lastDate]).toEqual([2, 2, TODAY]);
  });

  it('does not need the dates sorted', () => {
    expect(countStreak([TODAY, '2026-12-16', '2026-12-17'], TODAY).current).toBe(3);
  });

  it('remembers the empty numbers before a single tick today', () => {
    expect(countStreak([TODAY], TODAY)).toEqual(
      streakOf(1, 1, TODAY, { current: 0, longest: 0, lastDate: null }),
    );
  });
});
