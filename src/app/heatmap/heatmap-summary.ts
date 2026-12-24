import { Habit } from '../habits/habit';
import { countDoneOn } from './heatmap-grid';

export interface BestDay {
  date: string;
  done: number;
}

export interface HeatmapSummary {
  activeDays: number;
  bestDay: BestDay | null;
}

/** Days with any completion, and the day with the most habits done (the latest day on a tie). `days` is oldest first. */
export function summarizeHeatmap(
  days: readonly string[],
  habits: readonly Habit[],
): HeatmapSummary {
  let activeDays = 0;
  let bestDay: BestDay | null = null;
  for (const date of days) {
    const done = countDoneOn(date, habits);
    if (done <= 0) {
      continue;
    }
    activeDays += 1;
    if (bestDay === null || done >= bestDay.done) {
      bestDay = { date, done };
    }
  }
  return { activeDays, bestDay };
}
