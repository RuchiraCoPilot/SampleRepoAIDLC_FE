import { Habit } from '../habits/habit';
import { EMPTY_STREAK } from '../habits/streak';
import {
  buildHeatmapDays,
  buildHeatmapRows,
  buildMonthLabels,
  countDoneOn,
  levelForCount,
  weekdayIndex,
} from './heatmap-grid';

const TODAY = '2026-12-22';

function habitDone(name: string, completedDates: string[]): Habit {
  return {
    id: name,
    name,
    createdAt: '2026-12-01T00:00:00.000Z',
    completedDates,
    streak: EMPTY_STREAK,
  };
}

describe('buildHeatmapDays', () => {
  it('gives 84 unique ascending keys ending today', () => {
    const days = buildHeatmapDays(TODAY);
    expect(days).toHaveLength(84);
    expect(new Set(days).size).toBe(84);
    expect([...days].sort()).toEqual(days);
    expect(days[0]).toBe('2026-09-30');
    expect(days[83]).toBe('2026-12-22');
  });

  it('crosses a year end and daylight-saving changes one weekday at a time', () => {
    const days = buildHeatmapDays('2027-01-03');
    expect(days).toHaveLength(84);
    expect(days[0]).toBe('2026-10-12');
    expect(days[83]).toBe('2027-01-03');
    for (let index = 1; index < days.length; index++) {
      expect(weekdayIndex(days[index])).toBe((weekdayIndex(days[index - 1]) + 1) % 7);
    }
  });
});

describe('weekdayIndex', () => {
  it('counts Monday as 0 and Sunday as 6', () => {
    expect(weekdayIndex('2026-12-21')).toBe(0);
    expect(weekdayIndex('2026-12-22')).toBe(1);
    expect(weekdayIndex('2026-12-27')).toBe(6);
  });
});

describe('buildHeatmapRows', () => {
  it('lays 84 days out in 7 Monday-first rows of 13 weeks with blank edges', () => {
    const rows = buildHeatmapRows(TODAY);
    expect(rows).toHaveLength(7);
    for (const row of rows) {
      expect(row).toHaveLength(13);
    }
    expect(rows.map((row) => row[0])).toEqual([
      null,
      null,
      '2026-09-30',
      '2026-10-01',
      '2026-10-02',
      '2026-10-03',
      '2026-10-04',
    ]);
    expect(rows.map((row) => row[12])).toEqual([
      '2026-12-21',
      '2026-12-22',
      null,
      null,
      null,
      null,
      null,
    ]);
  });

  it('shows every day exactly once', () => {
    const shown = buildHeatmapRows(TODAY)
      .flat()
      .filter((key): key is string => key !== null)
      .sort();
    expect(shown).toEqual(buildHeatmapDays(TODAY));
  });

  it('has no blanks when the window is exactly 12 whole weeks', () => {
    const rows = buildHeatmapRows('2026-12-27');
    expect(rows).toHaveLength(7);
    for (const row of rows) {
      expect(row).toHaveLength(12);
      expect(row).not.toContain(null);
    }
    expect(rows[0][0]).toBe('2026-10-05');
    expect(rows[6][11]).toBe('2026-12-27');
  });
});

describe('countDoneOn', () => {
  const habits = [
    habitDone('Read', ['2026-12-22', '2026-12-21']),
    habitDone('Run', ['2026-12-22']),
    habitDone('Write', []),
  ];

  it('counts the habits done on a day', () => {
    expect(countDoneOn('2026-12-22', habits)).toBe(2);
    expect(countDoneOn('2026-12-21', habits)).toBe(1);
    expect(countDoneOn('2026-12-20', habits)).toBe(0);
  });

  it('is 0 with no habits', () => {
    expect(countDoneOn('2026-12-22', [])).toBe(0);
  });
});

describe('levelForCount', () => {
  it.each([
    [0, 4, 0],
    [1, 4, 1],
    [2, 4, 1],
    [3, 4, 2],
    [4, 4, 3],
    [1, 1, 3],
    [0, 1, 0],
    [1, 2, 1],
    [2, 3, 2],
    [0, 0, 0],
  ])('gives %i of %i habits level %i', (done, total, level) => {
    expect(levelForCount(done, total)).toBe(level);
  });
});

describe('buildMonthLabels', () => {
  it('puts each month at the column holding its 1st (today 2026-12-22)', () => {
    expect(buildMonthLabels(buildHeatmapRows('2026-12-22'))).toEqual([
      { text: 'Oct', span: 4 },
      { text: 'Nov', span: 5 },
      { text: 'Dec', span: 4 },
    ]);
  });

  it('blanks a first label that spans only one column (today 2027-01-12)', () => {
    expect(buildMonthLabels(buildHeatmapRows('2027-01-12'))).toEqual([
      { text: '', span: 1 },
      { text: 'Nov', span: 5 },
      { text: 'Dec', span: 4 },
      { text: 'Jan', span: 3 },
    ]);
  });

  it.each([
    '2026-12-22',
    '2026-12-20',
    '2026-12-31',
    '2027-01-01',
    '2028-02-29',
    '2026-03-01',
    '2026-11-30',
  ])('has spans that add up to the columns, for today %s', (today) => {
    const rows = buildHeatmapRows(today);
    const labels = buildMonthLabels(rows);
    expect(labels.reduce((sum, label) => sum + label.span, 0)).toBe(rows[0].length);
    expect(labels.every((label) => label.span >= 1)).toBe(true);
    if (labels[0].span < 2) {
      expect(labels[0].text).toBe('');
    } else {
      expect(labels[0].text).not.toBe('');
    }
    expect(labels.slice(1).every((label) => label.text !== '')).toBe(true);
  });
});
