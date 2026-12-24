import {
  describeActiveDays,
  describeBestDay,
  describeCount,
  describeDaysDone,
  describeHabitDay,
  NO_DAYS_DONE_TEXT,
} from './heatmap-labels';

describe('describeCount', () => {
  it.each([
    [3, 4, '3 of 4 habits done'],
    [1, 1, '1 of 1 habit done'],
    [0, 4, '0 of 4 habits done'],
    [0, 1, '0 of 1 habit done'],
  ])('describes %i of %i', (done, total, expected) => {
    expect(describeCount(done, total)).toBe(expected);
  });
});

describe('describeHabitDay', () => {
  it('says whether the habit was done', () => {
    expect(describeHabitDay('Read', true)).toBe('Read done');
    expect(describeHabitDay('Read', false)).toBe('Read not done');
  });
});

describe('summary sentences', () => {
  it('words the three sentences and the none-yet line', () => {
    expect(describeActiveDays(23, 84)).toBe('Days with a habit done: 23 of 84');
    expect(describeDaysDone(12, 84)).toBe('Days done: 12 of 84');
    expect(describeBestDay('Tue, Dec 8', 4, 4)).toBe('Best day: Tue, Dec 8 (4 of 4)');
    expect(NO_DAYS_DONE_TEXT).toBe('No habits done in the last 12 weeks yet.');
  });
});
