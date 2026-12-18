# Habit streaks — design

## Summary for product

**What the customer can do**
- See, for every habit, how many days in a row they've done it so far (the current streak).
- See the longest run of days in a row they've ever had for that habit (the longest streak).

**What they'll see**
- Under each habit's name, a small grey line, for example "Current streak: 3 days · Longest: 5 days".
- "1 day" when the number is one, "days" for every other number, including 0.
- A habit they've never ticked shows "Current streak: 0 days · Longest: 0 days".
- Ticking today's box raises the current streak at once. If that passes the longest streak, the longest goes up too.
- Unticking today's box puts both numbers back to exactly what they were before today's tick.

**Rules and limits**
- A streak counts days in a row that were ticked, ending today, or ending yesterday when today isn't ticked yet. So a streak never looks broken before the day is over.
- When the person opens the app and the last ticked day was before yesterday, the current streak shows 0. The longest streak stays.
- If the device's clock was moved back, so that the last tick looks like it's in the future, the current streak shows 0 until the habit is ticked again.
- Habits ticked before this update get their streaks worked out once from the days already ticked, so existing runs show up right away.
- Deleting a habit deletes its streaks too.
- Screen readers read the streak line out with the habit. It isn't announced on its own when it changes.

**Not included**
- Streak goals, badges, rewards or notifications.
- Rest days or skipped days inside a streak.
- The calendar view (a separate story).
- Ticking or changing past days (still only today can be ticked).

**Decisions that affect the product**
- The longest streak is shown next to the current one.
- Unticking today undoes today's tick exactly, including the longest streak.
- Existing ticks count towards streaks from the moment this update arrives.
- A clock moved back shows the current streak as 0 rather than risk showing a wrong number.

## Context

TASK-2 built the Angular 22 habit tracker (standalone, zoneless, `OnPush`, signals). Habits are saved in localStorage under `habit-tracker`, through `habit-storage.ts`, and `HabitStore` is the only code that touches storage. TASK-3 (`docs/specs/TASK-3-habit-check-off-design.md`, on branch `feature/TASK-3-check-off-habits-today`, PR #2) adds ticking habits off for today. Each habit gets `completedDates: string[]` of local `YYYY-MM-DD` keys, the saved format becomes version 2, and `HabitStore` gains `today`, `isDoneToday` and `setDoneToday`. Only today can be ticked, and "today" is the local date the page was opened on.

This story shows each habit's current and longest streak. It is a learning project, so the streak logic stays as small, pure functions that are easy to read and unit-test.

**Prerequisite — TASK-3 must be merged first.** This design is built on TASK-3's design, which is still in review. This ticket's snapshot of `main` (`8f89478`) doesn't contain it. Before any code is written for TASK-4, TASK-3 must be merged into `main`, and `/plan`'s base check must bring it onto this ticket with "Merge latest main". If TASK-3's design changes in review in a way that affects the interfaces below, this design is revised with `/spec TASK-4 --revise`. (Human's choice, over waiting for TASK-3 to merge before designing.)

**How the streak is kept (human's choice).** The streak numbers are saved with each habit and updated step by step on every tick and untick (approach B2). They are not worked out from the ticked dates every time. The ticked dates are read for streaks only once: by the one-time count when older saved data is upgraded.

## Repos

| Order | Repo | What changes |
|---|---|---|
| 1 | SampleRepoAIDLC_FE | Saved streak numbers per habit (saved format version 3, upgrading versions 2 and 1), pure streak functions, the streak line in each habit row, unit tests, README. Carries this design and the plan. |

## Decisions made during design

| Decision | Choice | Why |
|---|---|---|
| Show the longest streak | Yes, next to the current streak | The ticket's open question; human's choice. AC4 and AC6 expect it. |
| How streaks are kept | Saved on each habit and updated step by step on each tick and untick (B2) | Human's choice. Alternatives were working the numbers out from the dates on every display (A, my recommendation), or saving numbers that are recounted from the dates on load and on every tick (B1). |
| Undoing today's tick | Each habit also saves its numbers from before its last tick (`beforeLast`); unticking today restores them | Without it, unticking couldn't lower the longest streak correctly under B2. |
| Lapse on opening | At start-up, a current streak whose last ticked day isn't today or yesterday is set to 0 and saved; the longest is kept | Needed under B2 because saved numbers don't age by themselves (AC2, AC3). Human accepted. |
| Last tick in the future | Treated as lapsed (current 0) | Never show a wrong positive number after a clock change. My call, accepted. |
| Upgrading existing ticks | Count once from `completedDates` when version-2 data is upgraded; version 1 starts at 0 and 0 | Existing runs aren't lost. Human's choice over starting everyone at 0. |
| Saved format | `version: 3`, with a `streak` object on each habit | The loader rejects unknown versions, so a shape change needs a version bump and an upgrade (TASK-2 rule). |
| Bad streak in saved data | Treated as unreadable data (no habits, with the existing warning) | Same rule as TASK-2 and TASK-3's loader. |
| Day arithmetic | `previousDateKey` goes through `new Date(y, m - 1, d - 1)` and `toLocalDateKey` | Handles month and year ends, leap days and daylight-saving changes. It never parses `YYYY-MM-DD` with `new Date(string)`, which reads it as UTC. |
| Where the line is shown | Under the habit name in `HabitRow`, small grey text, built from `habit().streak` | No new input or page wiring is needed, and the number updates as soon as the habit record changes (AC5). |
| Wording | "Current streak: N day(s) · Longest: M day(s)", "1 day" singular | My call, accepted with the behaviour section. |
| Expiry and sensitivity (WEB-55, WEB-53) | Unchanged: streak numbers live inside the habit records, share the 365-day inactivity expiry, and aren't sensitive data | No PII, secrets or regulated data. |

## Interfaces

None between repos: only `SampleRepoAIDLC_FE` is touched, and the app calls no backend. These are the in-app interfaces the plan and code must follow, all under `src/app/habits/`. They build on TASK-3's interfaces (`toLocalDateKey`, `Habit.completedDates`, `HabitStore.today` / `isDoneToday` / `setDoneToday`, version-2 format), which must be on the branch first.

**Saved format** (localStorage key `habit-tracker`, owned by `habit-storage.ts`):

```json
{
  "version": 3,
  "lastUsedAt": "2026-12-18T09:00:00.000Z",
  "habits": [
    {
      "id": "3f1c…",
      "name": "Drink water",
      "createdAt": "2026-12-01T12:00:00.000Z",
      "completedDates": ["2026-12-16", "2026-12-17", "2026-12-18"],
      "streak": {
        "current": 3,
        "longest": 5,
        "lastDate": "2026-12-18",
        "beforeLast": { "current": 2, "longest": 5, "lastDate": "2026-12-17" }
      }
    }
  ]
}
```

- `STORAGE_VERSION = 3`. `saveHabits` always writes version 3.
- `loadHabits(storage, now)`:
  - version 3 is accepted as is;
  - version 2 (TASK-3's shape) is upgraded by setting `streak = countStreak(completedDates, toLocalDateKey(now))`;
  - version 1 is upgraded with `completedDates: []` (TASK-3) and `streak = EMPTY_STREAK`.
- On version 3, any of these makes the data unreadable (`[]` plus the existing `console.warn`, which never contains habit names), as today:
  - `streak` is missing or not an object;
  - `current` or `longest` isn't a whole number ≥ 0;
  - `lastDate` isn't `null` or a `YYYY-MM-DD` key;
  - `beforeLast` isn't `null` or an object with those three fields (a `beforeLast` inside `beforeLast` is not allowed).

  Any other version stays unreadable, and the expiry rule is unchanged.

**`local-date.ts`** (TASK-3's file), adds:
- `previousDateKey(key: string): string` — the local date key of the day before `key`: split into year, month and day, then `toLocalDateKey(new Date(year, month - 1, day - 1))`.

**`streak.ts`** (new, plain TypeScript, no Angular, no side effects):
- `interface StreakSnapshot { current: number; longest: number; lastDate: string | null }`
- `interface HabitStreak extends StreakSnapshot { beforeLast: StreakSnapshot | null }`
- `EMPTY_STREAK: HabitStreak = { current: 0, longest: 0, lastDate: null, beforeLast: null }`
- `checkToday(streak, today): HabitStreak`
  - If `streak.lastDate === today`, returns `streak` unchanged.
  - Otherwise `current` = `streak.current + 1` when `streak.lastDate === previousDateKey(today)`, else `1`; `longest` = `max(streak.longest, current)`; `lastDate` = `today`; `beforeLast` = `{ current, longest, lastDate }` of the old `streak`.
- `uncheckToday(streak, today): HabitStreak`
  - If `streak.lastDate !== today`, returns `streak` unchanged.
  - Otherwise returns `{ ...streak.beforeLast, beforeLast: null }`.
  - If `beforeLast` is `null` (not expected — every path that sets `lastDate` sets it), returns `{ current: 0, longest: streak.longest, lastDate: null, beforeLast: null }`.
- `refreshForToday(streak, today): HabitStreak`
  - If `streak.lastDate` is `today` or `previousDateKey(today)`, returns `streak` unchanged.
  - Otherwise returns `streak` with `current: 0`. Everything else is kept.
- `countStreak(completedDates, today): HabitStreak` — the one-time upgrade count:
  - ignores dates after `today` and duplicates, and sorts the rest;
  - `longest` is the longest run of consecutive days;
  - `lastDate` is the latest remaining date (`null` if none);
  - `current` is the length of the run ending at `lastDate` when `lastDate` is `today` or yesterday, else `0`;
  - `beforeLast` is the result of counting again without `lastDate` (its own `beforeLast` dropped), or `null` when `lastDate` is `null`.

  Small helpers are fine, as long as each function stays short and readable.

**`habit.ts`**:
- `Habit = { id: string; name: string; createdAt: string; completedDates: string[]; streak: HabitStreak }`.

**`HabitStore`** (`habit-store.ts`), changes to TASK-3's version:
- On creation, after `loadHabits`, every habit's `streak` is replaced by `refreshForToday(streak, today())`. The existing start-up save (when the list isn't empty) stores the result.
- `setDoneToday(id, isDone)` also sets that habit's `streak` to `checkToday(streak, today())` when `isDone`, or `uncheckToday(streak, today())` when not, in the same record replacement and the same save as `completedDates`. An unknown `id` still does nothing. A failed save still sets `saveFailed` and keeps the change on screen.
- `add()` creates habits with `streak: EMPTY_STREAK`. `remove(id)` is unchanged: the streak goes with the record.

**`HabitRow`** (`habit-row.ts` / `.html`):
- No new input or output.
- A `computed` built from `habit().streak` gives `Current streak: <current> <day|days> · Longest: <longest> <day|days>` ("day" only for 1).
- Shown under the habit name as `<p class="text-sm text-gray-500">`, with interpolation only (ANG-10). It isn't affected by TASK-3's done style.
- The checkbox, the name and the delete confirmation are unchanged.

**`HabitsPage`**: unchanged.

## Testing

All through `ng test` (Vitest with jsdom), with the in-memory `Storage` from `testing/memory-storage.ts` through `HABIT_STORAGE`, and `vi.useFakeTimers()` / `vi.setSystemTime()` with dates built in local time (e.g. `new Date(2026, 11, 18, 9, 0)`), so results are the same in every timezone. No test touches the real `localStorage` or depends on another test.

- **`local-date.spec.ts`** — `previousDateKey`:
  - `'2026-12-18'` → `'2026-12-17'`;
  - `'2026-12-01'` → `'2026-11-30'`;
  - `'2027-01-01'` → `'2026-12-31'`;
  - `'2028-03-01'` → `'2028-02-29'`;
  - a date on a daylight-saving change day.
- **`streak.spec.ts`**:
  - `checkToday`:
    - from `EMPTY_STREAK` gives 1/1;
    - from current 2 ending yesterday gives 3, and longest rises when passed (AC5);
    - from a lapsed streak it starts again at 1 and keeps the longest;
    - a run that crosses Nov 30 → Dec 1 and Dec 31 → Jan 1 keeps counting (AC7);
    - checking today twice changes nothing.
  - `uncheckToday`:
    - restores the exact numbers from before today's tick, including a lowered longest;
    - does nothing when today isn't the last date;
    - the `null` `beforeLast` fallback.
  - `refreshForToday`:
    - a last tick today or yesterday keeps current (AC2);
    - two or more days ago gives current 0 and keeps the longest (AC3);
    - a future `lastDate` gives 0.
  - `countStreak`:
    - today, yesterday and the day before, but not the day before that → 3 (AC1);
    - yesterday and the day before, not today → 2 (AC2);
    - last ticked two days ago → 0 (AC3);
    - no dates → 0/0 (AC4);
    - a 5-day run last month and a 2-day run now → longest 5, current 2 (AC6);
    - a run across a month boundary (AC7);
    - future dates and duplicates are ignored;
    - `beforeLast` matches a count without the last date.
- **`habit-storage.spec.ts`** (TASK-3's cases updated to version 3):
  - a version-3 round trip keeps `streak`;
  - version-2 data is upgraded with the counted streak (the AC1, AC3 and AC6 shapes);
  - version-1 data gets `completedDates: []` and `EMPTY_STREAK`;
  - each kind of bad streak, and version 4, → `[]` plus a warning without habit names;
  - `saveHabits` writes version 3;
  - the expiry cases still pass.
- **`habit-store.spec.ts`**:
  - at start-up a lapsed streak is set to 0, kept for a yesterday tick, and saved (AC2, AC3);
  - `setDoneToday(id, true)` raises the current streak 2 → 3 and saves it (AC5);
  - `setDoneToday(id, false)` restores the previous numbers;
  - a new habit has 0/0 (AC4);
  - ticking on three days in a row with the fake clock moved forward (a new store each day) gives 3, skipping a day resets to 1, and the longest is kept (AC1, AC6);
  - ticking one habit leaves the others' streaks unchanged;
  - removing a habit leaves no trace of its streak in storage;
  - start-up upgrades version-2 data and saves it back as version 3.
- **`habit-row.spec.ts`**:
  - shows "Current streak: 3 days · Longest: 5 days";
  - shows "1 day" for one and "0 days" for zero;
  - the existing checkbox and delete tests still pass.
- **`habits-page.spec.ts`** — clicking a habit's checkbox changes its streak line straight away (AC5), and the other habits' lines stay the same.
- **AC7:** covered by `streak.spec.ts` and `local-date.spec.ts` above.
- **Checks before a PR** (ANG-11, ANG-12): `npm test`, `npm run lint`, `npm run build` and `npx prettier --check .` all pass.
- **README:** "About your data" says that streak numbers are saved with each habit and deleted with it.

## Out of scope

- Streak goals, badges, rewards or notifications.
- Rest days or skipped days inside a streak.
- The calendar heatmap (separate story).
- Ticking or editing past or future days.
- Recounting streaks from the ticked dates after the one-time upgrade, or repairing numbers that disagree with the dates.
- Refreshing the page or the date automatically at midnight.
- Any backend, accounts or syncing between devices.
