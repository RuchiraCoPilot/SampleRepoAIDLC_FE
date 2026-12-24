import { Habit } from './habit';
import { EMPTY_STREAK } from './streak';
import { countDoneToday, describeProgress, isAllDone } from './today-progress';

const TODAY = '2026-12-22';

function habit(name: string, completedDates: string[]): Habit {
  return {
    id: name,
    name,
    createdAt: '2026-12-01T08:00:00.000Z',
    completedDates,
    streak: EMPTY_STREAK,
  };
}

describe('countDoneToday', () => {
  it('counts none, some, and ignores habits done only on other days', () => {
    expect(countDoneToday([], TODAY)).toBe(0);
    const habits = [
      habit('A', [TODAY]),
      habit('B', ['2026-12-21']),
      habit('C', [TODAY, '2026-12-20']),
    ];
    expect(countDoneToday(habits, TODAY)).toBe(2);
    expect(countDoneToday([habit('A', []), habit('B', [])], TODAY)).toBe(0);
  });
});

describe('describeProgress', () => {
  it.each([
    [2, 3, '2 of 3 done'],
    [0, 1, '0 of 1 done'],
    [3, 3, '3 of 3 done'],
  ])('words %i of %i as "%s"', (done, total, expected) => {
    expect(describeProgress(done, total)).toBe(expected);
  });
});

describe('isAllDone', () => {
  it.each([
    [3, 3, true],
    [2, 3, false],
    [0, 0, false],
  ])('%i of %i is %s', (done, total, expected) => {
    expect(isAllDone(done, total)).toBe(expected);
  });
});
