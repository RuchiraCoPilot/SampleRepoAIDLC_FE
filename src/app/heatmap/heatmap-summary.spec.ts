import { Habit } from '../habits/habit';
import { EMPTY_STREAK } from '../habits/streak';
import { buildHeatmapDays } from './heatmap-grid';
import { summarizeHeatmap } from './heatmap-summary';

const DAYS = buildHeatmapDays('2026-12-22');

function habit(name: string, completedDates: string[]): Habit {
  return {
    id: name,
    name,
    createdAt: '2026-12-01T08:00:00.000Z',
    completedDates,
    streak: EMPTY_STREAK,
  };
}

describe('summarizeHeatmap', () => {
  it('has no active days and no best day without habits or completions', () => {
    expect(summarizeHeatmap(DAYS, [])).toEqual({ activeDays: 0, bestDay: null });
    expect(summarizeHeatmap(DAYS, [habit('Read', [])])).toEqual({ activeDays: 0, bestDay: null });
  });

  it('counts the days with any completion', () => {
    const habits = [
      habit('Read', ['2026-12-20', '2026-12-18']),
      habit('Run', ['2026-12-20', '2026-12-16']),
    ];
    expect(summarizeHeatmap(DAYS, habits).activeDays).toBe(3);
  });

  it('picks the day with the most habits done', () => {
    const habits = [habit('Read', ['2026-12-20', '2026-12-18']), habit('Run', ['2026-12-20'])];
    expect(summarizeHeatmap(DAYS, habits).bestDay).toEqual({ date: '2026-12-20', done: 2 });
  });

  it('picks the latest day on a tie', () => {
    const habits = [
      habit('Read', ['2026-12-10', '2026-12-18']),
      habit('Run', ['2026-12-10', '2026-12-18']),
    ];
    expect(summarizeHeatmap(DAYS, habits).bestDay).toEqual({ date: '2026-12-18', done: 2 });
  });

  it('ignores completions outside the window', () => {
    const habits = [habit('Read', ['2026-09-29', '2027-01-05'])];
    expect(summarizeHeatmap(DAYS, habits)).toEqual({ activeDays: 0, bestDay: null });
  });

  it('works for one picked habit', () => {
    const read = habit('Read', ['2026-12-20', '2026-12-19', '2026-12-18']);
    expect(summarizeHeatmap(DAYS, [read]).activeDays).toBe(3);
    expect(summarizeHeatmap(DAYS, [read]).bestDay).toEqual({ date: '2026-12-20', done: 1 });
  });
});
