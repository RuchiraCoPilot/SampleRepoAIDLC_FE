import { previousDateKey } from './local-date';

/** The three numbers that describe a streak at one moment. */
export interface StreakSnapshot {
  current: number;
  longest: number;
  /** Local "YYYY-MM-DD" of the last day the habit was ticked, or null if never. */
  lastDate: string | null;
}

export interface HabitStreak extends StreakSnapshot {
  /** The numbers from before the last tick, so unticking that day can restore them exactly. */
  beforeLast: StreakSnapshot | null;
}

export const EMPTY_STREAK: HabitStreak = {
  current: 0,
  longest: 0,
  lastDate: null,
  beforeLast: null,
};

function snapshotOf(streak: StreakSnapshot): StreakSnapshot {
  return { current: streak.current, longest: streak.longest, lastDate: streak.lastDate };
}

/** Ticking today: +1 when the last tick was yesterday, otherwise a new run of 1. */
export function checkToday(streak: HabitStreak, today: string): HabitStreak {
  if (streak.lastDate === today) {
    return streak;
  }
  const current = streak.lastDate === previousDateKey(today) ? streak.current + 1 : 1;
  return {
    current,
    longest: Math.max(streak.longest, current),
    lastDate: today,
    beforeLast: snapshotOf(streak),
  };
}

/** Unticking today: put back the numbers saved before today's tick. */
export function uncheckToday(streak: HabitStreak, today: string): HabitStreak {
  if (streak.lastDate !== today) {
    return streak;
  }
  if (streak.beforeLast === null) {
    return { current: 0, longest: streak.longest, lastDate: null, beforeLast: null };
  }
  return { ...streak.beforeLast, beforeLast: null };
}

/** On opening the page: a run that is neither alive today nor yesterday (or is in the future) is over. */
export function refreshForToday(streak: HabitStreak, today: string): HabitStreak {
  if (streak.lastDate === today || streak.lastDate === previousDateKey(today)) {
    return streak;
  }
  return { ...streak, current: 0 };
}

/** dates: unique, ascending, none after today (string comparison works for YYYY-MM-DD). */
function summarize(dates: readonly string[], today: string): StreakSnapshot {
  let runLength = 0;
  let longest = 0;
  dates.forEach((date, index) => {
    runLength = index > 0 && dates[index - 1] === previousDateKey(date) ? runLength + 1 : 1;
    longest = Math.max(longest, runLength);
  });
  const lastDate = dates.at(-1) ?? null;
  const isLive = lastDate === today || lastDate === previousDateKey(today);
  return { current: isLive ? runLength : 0, longest, lastDate };
}

/** One-time count from saved dates, used when older saved data is upgraded. */
export function countStreak(completedDates: readonly string[], today: string): HabitStreak {
  const dates = [...new Set(completedDates)].filter((date) => date <= today).sort();
  const beforeLast = dates.length === 0 ? null : summarize(dates.slice(0, -1), today);
  return { ...summarize(dates, today), beforeLast };
}
