import { Habit } from '../habits/habit';
import { localDateKeyToDate, shiftDateKey } from '../habits/local-date';

export const HEATMAP_DAYS = 84;
const DAYS_PER_WEEK = 7;

/** 0 none, 1 some, 2 most, 3 all. */
export type HeatLevel = 0 | 1 | 2 | 3;

/** The 84 date keys ending on `today`, oldest first. */
export function buildHeatmapDays(today: string): string[] {
  const first = shiftDateKey(today, -(HEATMAP_DAYS - 1));
  return Array.from({ length: HEATMAP_DAYS }, (_, index) => shiftDateKey(first, index));
}

/** 0 = Monday ... 6 = Sunday. */
export function weekdayIndex(key: string): number {
  return (localDateKeyToDate(key).getDay() + 6) % DAYS_PER_WEEK;
}

/** Seven Monday-first rows, one entry per week column (oldest left); `null` pads the first and last weeks. */
export function buildHeatmapRows(today: string): (string | null)[][] {
  const days = buildHeatmapDays(today);
  const leading = weekdayIndex(days[0]);
  const columns = Math.ceil((leading + HEATMAP_DAYS) / DAYS_PER_WEEK);
  return Array.from({ length: DAYS_PER_WEEK }, (_, row) =>
    Array.from(
      { length: columns },
      (_, column) => days[column * DAYS_PER_WEEK + row - leading] ?? null,
    ),
  );
}

export function countDoneOn(date: string, habits: readonly Habit[]): number {
  return habits.filter((habit) => habit.completedDates.includes(date)).length;
}

export function levelForCount(done: number, total: number): HeatLevel {
  if (done <= 0 || total <= 0) {
    return 0;
  }
  if (done >= total) {
    return 3;
  }
  return done * 2 > total ? 2 : 1;
}

export interface MonthLabel {
  text: string;
  span: number;
}

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function monthOfKey(key: string): number {
  return Number(key.slice(5, 7)) - 1;
}

/**
 * One label per month along the top of the grid: it sits over the column holding that month's 1st
 * and spans until the next month starts. A first label that spans a single column is left blank.
 */
export function buildMonthLabels(rows: (string | null)[][]): MonthLabel[] {
  const columns = rows[0]?.length ?? 0;
  const starts: { column: number; month: number }[] = [];
  for (let column = 0; column < columns; column++) {
    const keys = rows.map((row) => row[column]).filter((key): key is string => key !== null);
    const first = keys.find((key) => key.endsWith('-01'));
    if (first !== undefined) {
      starts.push({ column, month: monthOfKey(first) });
    } else if (column === 0 && keys.length > 0) {
      starts.push({ column, month: monthOfKey(keys[0]) });
    }
  }
  return starts.map((start, index) => {
    const end = starts[index + 1]?.column ?? columns;
    const span = end - start.column;
    return { text: index === 0 && span < 2 ? '' : MONTH_NAMES[start.month], span };
  });
}
