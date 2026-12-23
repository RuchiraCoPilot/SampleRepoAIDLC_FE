import { describeCount, describeHabitDay } from './heatmap-labels';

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
