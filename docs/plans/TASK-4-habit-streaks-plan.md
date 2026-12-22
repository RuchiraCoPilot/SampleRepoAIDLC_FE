# Habit streaks Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show each habit's current streak and longest streak under its name in the Angular habit tracker, kept as numbers saved on each habit and updated step by step on every tick and untick.

**Architecture:** A new plain-TypeScript `streak.ts` holds the pure functions (`checkToday`, `uncheckToday`, `refreshForToday`, `countStreak`) and the `HabitStreak` type. `Habit` gets a `streak` field, the saved value moves to `version: 3` (versions 2 and 1 are upgraded on load, version 2 by counting the saved dates once). `HabitStore` (still the only code that touches storage) refreshes every streak at start-up and applies check/uncheck inside `setDoneToday`. `HabitRow` shows the line from `habit().streak`; `HabitsPage` is unchanged.

**Tech Stack:** Angular 22 (standalone, zoneless, `OnPush`, signals), TypeScript `~6.0` strict, Tailwind CSS 4, Vitest + jsdom through `ng test`, angular-eslint, Prettier. No new packages.

**Spec:** `docs/specs/TASK-4-habit-streaks-design.md` (approved at commit `ac3e7732bc51a63f7c0ed372c3911a300bc19f2c`)

## Prerequisite: TASK-3 is on this branch (done)

This plan builds on TASK-3's interfaces (`toLocalDateKey`, `localDateKeyToDate`, `isLocalDateKey`, `Habit.completedDates`, saved format version 2 with the version-1 migration, `HabitStore.today` / `isDoneToday` / `setDoneToday`, `HabitRow`'s `isDone` input). TASK-3 was merged into `main` as `73809d2` (PR #2) and brought onto this branch by the base check ("Merge latest main", merge commit `04642c9`), so this ticket's base is now `73809d2`. Every file name, signature and existing test quoted below was re-read from the merged code on this branch. Where TASK-3's merged code differs from the branch the first draft was written against, the affected tasks were fixed in this round: Task 1 reuses `localDateKeyToDate`, Task 4 names the merged fixtures and test titles (`OLD_HABIT`, the UTC `NOW`, the store spec's existing tests) and the `LegacyHabit` type, and Task 6 places the README sentence after TASK-3's.

## Global Constraints

Every task's requirements include these (values copied from the design; the repo's own Project Context is `docs/specs/TASK-2-habit-list-app-design.md` and `docs/plans/TASK-2-habit-list-app-plan.md`, and its file names are kebab-case, which takes precedence over the camelCase file-name rule in `.claude/conventions/design/architecture-conventions.md`).

- Saved value: key `habit-tracker`, `{ "version": 3, "lastUsedAt": <ISO>, "habits": [{ id, name, createdAt, completedDates, streak }] }` with `streak = { current, longest, lastDate, beforeLast }`; `STORAGE_VERSION = 3`; `saveHabits` always writes version 3.
- Loading: version 3 as is; version 2 upgraded with `streak = countStreak(completedDates, toLocalDateKey(now))`; version 1 upgraded with `completedDates: []` and `streak = EMPTY_STREAK`; any other version is unreadable. On version 3, a `streak` that is missing or not an object, a `current` or `longest` that is not a whole number >= 0, a `lastDate` that is not `null` or a `YYYY-MM-DD` key, or a `beforeLast` that is not `null` or an object with those three fields (a `beforeLast` inside `beforeLast` is not allowed) makes the data unreadable: `[]` plus the existing `console.warn`, which never contains habit names. Expiry stays 365 days.
- Day arithmetic: `previousDateKey` goes through `new Date(year, month - 1, day - 1)` and `toLocalDateKey`; never `new Date("YYYY-MM-DD")` (that parses as UTC) and never `toISOString()`.
- Exact user-facing line: `Current streak: <current> <day|days> · Longest: <longest> <day|days>` (middle dot U+00B7; `day` only for 1, `days` for every other number including 0), in `<p class="text-sm text-gray-500">` under the habit name, interpolation only (ANG-10, WEB-30), no live region (it is not announced on its own).
- A last tick in the future (clock moved back) is treated as lapsed: current 0. Only today can be ticked or unticked; `today` is the store's page-load date.
- Streak numbers live inside the habit records: no PII or secrets (WEB-52, WEB-53), same 365-day expiry (WEB-55).
- Standalone components, every component `OnPush`, signals for local state, Tailwind utility classes only (ANG-02, ANG-14); logic in plain functions outside components (ANG-04).
- Tests: `ng test` (Vitest, jsdom), `TestBed`, specs next to the code, the in-memory `Storage` from `testing/memory-storage.ts` provided through `HABIT_STORAGE`; **fixed test dates are built in local time** (`new Date(2026, 11, 18, 9, 0)`) so they pass in every timezone; no test touches the real `localStorage` or depends on another test.
- Code style: no `any`, no `console.log`, booleans prefixed `is`/`has`/`should`, constants `UPPER_SNAKE_CASE`, at most 3 parameters and about 30 lines per function, bracket access (`candidate['id']`) on `Record<string, unknown>` like the existing code.
- Before a PR: `npm test`, `npm run lint`, `npm run build` and `npx prettier --check .` all pass (ANG-11, ANG-12). Commit messages follow Conventional Commits (`type(scope): subject`).

## Review Focus

Inputs and conditions the design implies but no acceptance criterion exercises, most likely first. Each has its test in the task that owns the code.

- The clock was moved back, so the saved last tick is in the future: current shows 0, and a later tick starts again at 1 instead of continuing (Tasks 2 and 5).
- Unticking today after the page was reloaded on the same day still restores the exact numbers from before today's tick, because `beforeLast` is saved (Task 5).
- Saved version-2 data holding duplicate or future dates counts each day once and never counts a future day (Task 3).
- Saved streak numbers that are fractions, negative or deeper-nested than allowed are unreadable data, never shown as `NaN` or a negative count (Task 4).
- A page left open past midnight keeps ticking for the page-load date, and its streak uses that same date (Task 5).

## Repo map

| Order | Repo               | Tasks | What changes                                                                                                                                                                                  |
| ----- | ------------------ | ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | SampleRepoAIDLC_FE | 1–6   | `previousDateKey`, `streak.ts` (pure functions and the one-time count), `Habit.streak` + saved format version 3 with upgrades, `HabitStore` refresh/check/uncheck, streak line in `HabitRow`, README |

## Repo 1: SampleRepoAIDLC_FE

All paths below are relative to the repo root (the app lives at `.`; sources are under `src/app/habits/`). Package check done while planning: this plan adds no package, so no registry or license check applies and `package.json` / `package-lock.json` do not change. No task produces build output or secret files, so `.gitignore` does not change. Run one spec with `npm test -- --watch=false --include src/app/habits/<name>.spec.ts`; run everything with `npm test -- --watch=false`.

### Task 1 [SampleRepoAIDLC_FE]: `previousDateKey`

**Files:**

- Modify: `src/app/habits/local-date.ts`
- Test: `src/app/habits/local-date.spec.ts`

**Interfaces:**

- Consumes: `toLocalDateKey(date: Date): string` (TASK-3, same file).
- Produces: `previousDateKey(key: string): string` — the local date key of the day before `key`.

- [ ] **Step 1: Write the failing tests** — add `previousDateKey` to the spec's import and append inside the existing `describe`:

```ts
it.each([
  ['2026-12-18', '2026-12-17'],
  ['2026-12-01', '2026-11-30'],
  ['2027-01-01', '2026-12-31'],
  ['2028-03-01', '2028-02-29'],
  ['2026-03-01', '2026-02-28'],
  ['2026-03-08', '2026-03-07'], // US daylight-saving start
  ['2026-03-29', '2026-03-28'], // EU daylight-saving start
  ['2026-11-01', '2026-10-31'], // US daylight-saving end
  ['2026-10-25', '2026-10-24'], // EU daylight-saving end
])('gives %s the previous day %s', (key, expected) => {
  expect(previousDateKey(key)).toBe(expected);
});
```

- [ ] **Step 2: Run to verify it fails** — `npm test -- --watch=false --include src/app/habits/local-date.spec.ts`. Expected: FAIL, `previousDateKey` is not exported.
- [ ] **Step 3: Implement `export function previousDateKey(key: string): string` in `local-date.ts`** — reuse `localDateKeyToDate(key)` (same file, local midnight of the key's day) and return `toLocalDateKey(new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1))`, which is the design's `new Date(year, month - 1, day - 1)` without splitting the key a second time. A one-line comment says why: building from parts handles month and year ends, leap days and daylight-saving changes, which `new Date(key)` (UTC) and subtracting 24 hours would not.
- [ ] **Step 4: Run to verify it passes** — same command. Expected: PASS.
- [ ] **Step 5: Commit**

```bash
git add src/app/habits/local-date.ts src/app/habits/local-date.spec.ts
git commit -m "feat(habits): add previousDateKey"
```

### Task 2 [SampleRepoAIDLC_FE]: Streak types and the tick, untick and refresh functions

**Files:**

- Create: `src/app/habits/streak.ts`
- Test: `src/app/habits/streak.spec.ts`

**Interfaces:**

- Consumes: `previousDateKey` (Task 1).
- Produces, all exported from `streak.ts`:
  - `interface StreakSnapshot { current: number; longest: number; lastDate: string | null }`
  - `interface HabitStreak extends StreakSnapshot { beforeLast: StreakSnapshot | null }`
  - `const EMPTY_STREAK: HabitStreak = { current: 0, longest: 0, lastDate: null, beforeLast: null }`
  - `checkToday(streak: HabitStreak, today: string): HabitStreak`
  - `uncheckToday(streak: HabitStreak, today: string): HabitStreak`
  - `refreshForToday(streak: HabitStreak, today: string): HabitStreak`

- [ ] **Step 1: Write the failing tests in `streak.spec.ts`** (pure functions: no fake timers, no TestBed)

```ts
import { checkToday, EMPTY_STREAK, HabitStreak, refreshForToday, uncheckToday } from './streak';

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
```

- [ ] **Step 2: Run to verify it fails** — `npm test -- --watch=false --include src/app/habits/streak.spec.ts`. Expected: FAIL, module `./streak` not found.
- [ ] **Step 3: Implement the types, `EMPTY_STREAK` and the three functions in `streak.ts`**, plain TypeScript, no Angular, no side effects, none changing its input (return a new object, or the same one where the tests above say "does nothing" / "keeps"):
  - `checkToday`: return the input when `lastDate === today`; otherwise `current` is `streak.current + 1` when `lastDate === previousDateKey(today)` else `1`, `longest` is `Math.max(streak.longest, current)`, `lastDate` is `today`, `beforeLast` is `{ current, longest, lastDate }` of the old streak.
  - `uncheckToday`: return the input when `lastDate !== today`; otherwise `{ ...streak.beforeLast, beforeLast: null }`, or `{ current: 0, longest: streak.longest, lastDate: null, beforeLast: null }` when `beforeLast` is `null`.
  - `refreshForToday`: return the input when `lastDate` is `today` or `previousDateKey(today)`; otherwise `{ ...streak, current: 0 }`.
- [ ] **Step 4: Run to verify it passes** — same command. Expected: PASS.
- [ ] **Step 5: Commit**

```bash
git add src/app/habits/streak.ts src/app/habits/streak.spec.ts
git commit -m "feat(habits): add streak types and tick, untick and refresh functions"
```

### Task 3 [SampleRepoAIDLC_FE]: `countStreak`, the one-time count

**Files:**

- Modify: `src/app/habits/streak.ts`
- Test: `src/app/habits/streak.spec.ts`

**Interfaces:**

- Consumes: `previousDateKey` (Task 1), `HabitStreak`, `StreakSnapshot`, `EMPTY_STREAK` (Task 2).
- Produces: `countStreak(completedDates: readonly string[], today: string): HabitStreak` — counts a streak from saved dates; `beforeLast` is a plain `StreakSnapshot` or `null`.

- [ ] **Step 1: Write the failing tests** — add `countStreak` to the spec's import and append (`TODAY` is `'2026-12-18'`):

```ts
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
```

- [ ] **Step 2: Run to verify it fails** — `npm test -- --watch=false --include src/app/habits/streak.spec.ts`. Expected: FAIL, `countStreak` is not exported.
- [ ] **Step 3: Implement `countStreak(completedDates: readonly string[], today: string): HabitStreak` in `streak.ts`** with a private helper `summarize(sortedDates: readonly string[], today: string): StreakSnapshot`. The algorithm the signature and tests do not fix:

```ts
// dates: unique, ascending, none after today (string comparison works for YYYY-MM-DD)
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
```

`countStreak` keeps the unique dates `<= today`, sorts them, and returns `{ ...summarize(dates, today), beforeLast }` where `beforeLast` is `summarize(dates.slice(0, -1), today)` (a snapshot, so its own `beforeLast` is dropped) or `null` when there are no dates.

- [ ] **Step 4: Run to verify it passes** — same command. Expected: PASS (Task 2's tests too).
- [ ] **Step 5: Commit**

```bash
git add src/app/habits/streak.ts src/app/habits/streak.spec.ts
git commit -m "feat(habits): count a streak from saved dates"
```

### Task 4 [SampleRepoAIDLC_FE]: `Habit.streak` and saved format version 3

**Files:**

- Modify: `src/app/habits/habit.ts`, `src/app/habits/habit-storage.ts`, `src/app/habits/habit-store.ts` (only `add()`)
- Test: `src/app/habits/habit-storage.spec.ts`; fixtures only in `src/app/habits/habit-store.spec.ts`, `src/app/habits/habit-row.spec.ts`, `src/app/habits/habits-page.spec.ts`

**Interfaces:**

- Consumes: `HabitStreak`, `StreakSnapshot`, `EMPTY_STREAK` (Task 2), `countStreak` (Task 3), `isLocalDateKey`, `toLocalDateKey` (TASK-3).
- Produces:
  - `Habit` gains `streak: HabitStreak` (`habit.ts`, with a one-line doc comment as on the other fields).
  - `STORAGE_VERSION = 3`; `loadHabits(storage: Storage, now: Date): Habit[]` and `saveHabits(storage: Storage, habits: readonly Habit[], now: Date): boolean` keep their signatures. Internally `readStoredData` now also takes `now`, because upgrading version 2 needs today's key.

- [ ] **Step 1: Update `habit-storage.spec.ts` for version 3.** The merged file already has `OLD_HABIT` (the version-1 shape: id, name, createdAt), `HABIT`, a `stored(overrides)` helper defaulting to `version: 2`, and a UTC `NOW = new Date('2026-12-17T12:00:00.000Z')`. Keep every TASK-3 test that still applies and change these parts (the rest of the file stays as it is; import `EMPTY_STREAK`, `HabitStreak` and `countStreak` from `./streak`). `OLD_HABIT` stays as it is and is the version-1 habit in the snippets below:

```ts
const NOW = new Date(2026, 11, 17, 12, 0); // replaces the UTC NOW: local time, so today's key is 2026-12-17 everywhere
const STREAK: HabitStreak = {
  current: 3,
  longest: 5,
  lastDate: '2026-12-17',
  beforeLast: { current: 2, longest: 5, lastDate: '2026-12-16' },
};
const HABIT: Habit = {
  id: 'h1',
  name: 'Drink water',
  createdAt: '2026-12-01T08:00:00.000Z',
  completedDates: ['2026-12-17'],
  streak: STREAK,
};
const V2_HABIT = { id: 'h1', name: 'Drink water', createdAt: HABIT.createdAt, completedDates: [] as string[] };

function stored(overrides: object): string {
  return JSON.stringify({ version: 3, lastUsedAt: NOW.toISOString(), habits: [HABIT], ...overrides });
}
function withStreak(overrides: object): string {
  return stored({ habits: [{ ...HABIT, streak: { ...STREAK, ...overrides } }] });
}
```

  New and changed tests (use the existing `it.each` "treats %s as no habits and warns without the habit names" for every unreadable case, with TASK-3's cases carried over, `stored({ version: 3 })` replaced by `stored({ version: 4 })`, and the case "version 2 without completedDates" renamed "version 3 without completedDates" because `stored(...)` now defaults to version 3; the existing two-habit test "loads version-1 data with an empty completedDates on every habit" is changed into the version-1 test below, keeping its second habit `read`):

```ts
it('saves in the documented version-3 format and loads it back', () => {
  const storage = createMemoryStorage();
  expect(saveHabits(storage, [HABIT], NOW)).toBe(true);
  expect(JSON.parse(storage.getItem(STORAGE_KEY)!)).toEqual({
    version: 3,
    lastUsedAt: NOW.toISOString(),
    habits: [HABIT],
  });
  expect(loadHabits(storage, NOW)).toEqual([HABIT]);
});

// added to the unreadable cases of the it.each
['wrong version', stored({ version: 4 })],
['version 3 without a streak', stored({ habits: [{ ...V2_HABIT }] })],
['a streak that is not an object', stored({ habits: [{ ...HABIT, streak: 'x' }] })],
['a negative current', withStreak({ current: -1 })],
['a fractional current', withStreak({ current: 1.5 })],
['a longest that is not a number', withStreak({ longest: '5' })],
['a lastDate that is not a date key', withStreak({ lastDate: '2026-1-8' })],
['a lastDate that is a number', withStreak({ lastDate: 20261217 })],
['a missing beforeLast', withStreak({ beforeLast: undefined })],
['a beforeLast that is not an object', withStreak({ beforeLast: 'x' })],
['a beforeLast without a longest', withStreak({ beforeLast: { current: 1, lastDate: null } })],
[
  'a beforeLast inside a beforeLast',
  withStreak({ beforeLast: { ...STREAK.beforeLast, beforeLast: STREAK.beforeLast } }),
],

it('accepts a null lastDate and a null beforeLast', () => {
  const storage = createMemoryStorage();
  storage.setItem(STORAGE_KEY, withStreak({ current: 0, longest: 0, lastDate: null, beforeLast: null }));
  expect(loadHabits(storage, NOW)[0].streak).toEqual(EMPTY_STREAK);
});

it.each([
  ['AC1', ['2026-12-14', '2026-12-15', '2026-12-17']],
  ['AC3', ['2026-12-14', '2026-12-15']],
  ['AC6', ['2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13', '2026-11-14', '2026-12-17']],
])('upgrades version-2 data by counting the saved dates once (%s shape)', (_label, dates) => {
  const storage = createMemoryStorage();
  storage.setItem(STORAGE_KEY, stored({ version: 2, habits: [{ ...V2_HABIT, completedDates: dates }] }));
  expect(loadHabits(storage, NOW)[0]).toEqual({
    ...V2_HABIT,
    completedDates: dates,
    streak: countStreak(dates, '2026-12-17'),
  });
});

it('upgrades a version-2 habit to the exact counted numbers', () => {
  const storage = createMemoryStorage();
  const completedDates = ['2026-12-15', '2026-12-16', '2026-12-17'];
  storage.setItem(STORAGE_KEY, stored({ version: 2, habits: [{ ...V2_HABIT, completedDates }] }));
  expect(loadHabits(storage, NOW)[0].streak).toEqual({
    current: 3,
    longest: 3,
    lastDate: '2026-12-17',
    beforeLast: { current: 2, longest: 2, lastDate: '2026-12-16' },
  });
});

it('treats version-2 data without completedDates as unreadable', () => {
  const storage = createMemoryStorage();
  storage.setItem(STORAGE_KEY, stored({ version: 2, habits: [OLD_HABIT] }));
  expect(loadHabits(storage, NOW)).toEqual([]);
  expect(console.warn).toHaveBeenCalledOnce();
});

it('loads version-1 data with empty completedDates and an empty streak on every habit', () => {
  const storage = createMemoryStorage();
  storage.setItem(STORAGE_KEY, stored({ version: 1, habits: [OLD_HABIT] }));
  expect(loadHabits(storage, NOW)).toEqual([{ ...OLD_HABIT, completedDates: [], streak: EMPTY_STREAK }]);
});
```

  The expiry tests (365 days kept, older cleared with the key removed, a future `lastUsedAt` not expired, version-1 data older than 365 days still cleared) stay and run against version-3 `stored(...)`; add the same "older than 365 days is cleared" case for version 2.
- [ ] **Step 2: Fix the fixtures other specs need so the project still compiles** — `habit-store.spec.ts`: add `streak: EMPTY_STREAK` to the two habits saved through `saveHabits` (the one in "re-saves at start-up so the 365-day clock restarts" and the `{ ...twice, completedDates: [...] }` one in "unticks fully when today is listed twice in the saved data"); in "migrates version-1 data at start-up and saves it back as version 2" expect `[{ ...old, completedDates: [], streak: EMPTY_STREAK }]`, version `3`, and rename it "… saves it back as version 3". `habit-row.spec.ts`: add `streak: EMPTY_STREAK` to `HABIT`. `habits-page.spec.ts`: add `streak: EMPTY_STREAK` in the `habit(name)` helper. Import `EMPTY_STREAK` from `./streak` in each.
- [ ] **Step 3: Run to verify it fails** — `npm test -- --watch=false --include src/app/habits/habit-storage.spec.ts`. Expected: FAIL (version 3 not accepted, no upgrade, no `streak`).
- [ ] **Step 4: Implement the format change.**
  - `habit.ts`: `streak: HabitStreak` on `Habit`.
  - `habit-storage.ts`: `STORAGE_VERSION = 3`; keep `LEGACY_VERSION = 1` and add `PREVIOUS_VERSION = 2`; change `type LegacyHabit = Omit<Habit, 'completedDates'>` to `Omit<Habit, 'completedDates' | 'streak'>` (so `hasHabitFields` still describes only the three fields every version has); move the date-keys check out of `isHabit` into a `hasCompletedDates(value: unknown): boolean` helper used by both `isHabit` and the version-2 upgrade; add the private guards below; version 3 is accepted when `isStoredData` passes with `isHabit` now also requiring `isHabitStreak(candidate['streak'])`; replace `migrateLegacyData(value)` with `upgradeOlderData(value: unknown, now: Date): StoredData | null`, which accepts a version-1 value (every habit passes `hasHabitFields`; each becomes `{ ...habit, completedDates: [], streak: EMPTY_STREAK }`) or a version-2 value (every habit passes `hasHabitFields` and has a `completedDates` array of date keys; each gets `streak: countStreak(habit.completedDates, toLocalDateKey(now))`), both keeping `lastUsedAt` and requiring it to be a valid date as today, and returns `null` for anything else. `readStoredData(storage: Storage, now: Date)` passes `now` through and `loadHabits` passes its own `now`. Everything else (warning text, expiry, `saveHabits`) is unchanged.

```ts
function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function isStreakSnapshot(value: unknown): value is StreakSnapshot {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    isCount(candidate['current']) &&
    isCount(candidate['longest']) &&
    (candidate['lastDate'] === null || isLocalDateKey(candidate['lastDate']))
  );
}

function isHabitStreak(value: unknown): value is HabitStreak {
  if (!isStreakSnapshot(value)) {
    return false;
  }
  const beforeLast = (value as unknown as Record<string, unknown>)['beforeLast'];
  return beforeLast === null || (isStreakSnapshot(beforeLast) && !('beforeLast' in beforeLast));
}
```

  - `habit-store.ts`: in `add()` create the habit with `streak: EMPTY_STREAK` (import from `./streak`). Nothing else in the store changes in this task.
- [ ] **Step 5: Run the whole suite** — `npm test -- --watch=false`. Expected: PASS (storage spec, and every other spec through the fixture fixes).
- [ ] **Step 6: Commit**

```bash
git add src/app/habits/habit.ts src/app/habits/habit-storage.ts src/app/habits/habit-store.ts \
  src/app/habits/habit-storage.spec.ts src/app/habits/habit-store.spec.ts \
  src/app/habits/habit-row.spec.ts src/app/habits/habits-page.spec.ts
git commit -m "feat(habits): save streak numbers with each habit (format version 3)"
```

### Task 5 [SampleRepoAIDLC_FE]: `HabitStore` keeps the streaks up to date

**Files:**

- Modify: `src/app/habits/habit-store.ts`
- Test: `src/app/habits/habit-store.spec.ts`

**Interfaces:**

- Consumes: `refreshForToday`, `checkToday`, `uncheckToday` (Task 2), `Habit.streak` (Task 4), `HabitStore.today` (TASK-3).
- Produces: no new public members. Behaviour: after loading, every habit's `streak` is `refreshForToday(streak, today())`, saved by the existing start-up save; `setDoneToday(id, isDone)` also sets `streak` to `checkToday` / `uncheckToday` of `today()` in the same record update and the same save as `completedDates`.

- [ ] **Step 1: Write the failing tests** — inside `describe('HabitStore')`, as a sibling of the TASK-3 `describe('checking habits off for today')` (imports needed: `EMPTY_STREAK`, `HabitStreak` from `./streak`):

```ts
describe('streaks', () => {
  const day = (dayOfMonth: number): Date => new Date(2026, 11, dayOfMonth, 9, 0);

  function seed(storage: Storage, streak: HabitStreak, completedDates: string[] = []): void {
    saveHabits(
      storage,
      [{ id: 'h1', name: 'Drink water', createdAt: day(1).toISOString(), completedDates, streak }],
      day(18),
    );
  }

  beforeEach(() => vi.setSystemTime(day(18)));

  it('sets a lapsed current streak to 0 at start-up, keeps the longest and saves it (AC3)', () => {
    const storage = createMemoryStorage();
    seed(storage, { current: 3, longest: 5, lastDate: '2026-12-15', beforeLast: null });
    const expected = { current: 0, longest: 5, lastDate: '2026-12-15', beforeLast: null };
    expect(createStore(storage).habits()[0].streak).toEqual(expected);
    expect(loadHabits(storage, day(18))[0].streak).toEqual(expected);
  });

  it('keeps a current streak whose last tick was yesterday (AC2)', () => {
    const storage = createMemoryStorage();
    const streak = { current: 2, longest: 2, lastDate: '2026-12-17', beforeLast: null };
    seed(storage, streak);
    expect(createStore(storage).habits()[0].streak).toEqual(streak);
  });

  it('shows 0 when the last tick is in the future, then starts again at 1 on a tick', () => {
    const storage = createMemoryStorage();
    seed(storage, { current: 3, longest: 3, lastDate: '2026-12-25', beforeLast: null });
    const store = createStore(storage);
    expect(store.habits()[0].streak.current).toBe(0);
    store.setDoneToday('h1', true);
    expect(store.habits()[0].streak).toMatchObject({ current: 1, longest: 3, lastDate: '2026-12-18' });
  });

  it('raises the current and longest streak on a tick and saves it (AC5)', () => {
    const storage = createMemoryStorage();
    seed(storage, { current: 2, longest: 2, lastDate: '2026-12-17', beforeLast: null }, [
      '2026-12-16',
      '2026-12-17',
    ]);
    const store = createStore(storage);
    store.setDoneToday('h1', true);
    const expected = {
      current: 3,
      longest: 3,
      lastDate: '2026-12-18',
      beforeLast: { current: 2, longest: 2, lastDate: '2026-12-17' },
    };
    expect(store.habits()[0].streak).toEqual(expected);
    expect(loadHabits(storage, day(18))[0].streak).toEqual(expected);
  });

  it('restores the numbers from before today’s tick on an untick and saves them', () => {
    const storage = createMemoryStorage();
    const before = { current: 2, longest: 2, lastDate: '2026-12-17', beforeLast: null };
    seed(storage, before, ['2026-12-16', '2026-12-17']);
    const store = createStore(storage);
    store.setDoneToday('h1', true);
    store.setDoneToday('h1', false);
    expect(store.habits()[0].streak).toEqual(before);
    expect(loadHabits(storage, day(18))[0].streak).toEqual(before);
  });

  it('still restores the exact numbers when unticking after a reload on the same day', () => {
    const storage = createMemoryStorage();
    const before = { current: 4, longest: 4, lastDate: '2026-12-17', beforeLast: null };
    seed(storage, before);
    createStore(storage).setDoneToday('h1', true);
    TestBed.resetTestingModule();
    const reloaded = createStore(storage);
    reloaded.setDoneToday('h1', false);
    expect(reloaded.habits()[0].streak).toEqual(before);
  });

  it('gives a new habit 0 and 0 (AC4)', () => {
    const store = createStore(createMemoryStorage());
    store.add('Drink water');
    expect(store.habits()[0].streak).toEqual(EMPTY_STREAK);
  });

  it('counts three days in a row, restarts after a skipped day and keeps the longest (AC1, AC6)', () => {
    const storage = createMemoryStorage();
    createStore(storage).add('Drink water');
    const { id } = loadHabits(storage, day(18))[0];
    const currents: number[] = [];
    let streak: HabitStreak = EMPTY_STREAK;
    for (const date of [day(18), day(19), day(20), day(22)]) {
      TestBed.resetTestingModule();
      vi.setSystemTime(date);
      const store = createStore(storage);
      store.setDoneToday(id, true);
      streak = store.habits()[0].streak;
      currents.push(streak.current);
    }
    expect(currents).toEqual([1, 2, 3, 1]);
    expect(streak.longest).toBe(3);
  });

  it('leaves the other habits’ streaks untouched when one is ticked', () => {
    const store = createStore(createMemoryStorage());
    store.add('Drink water');
    store.add('Read');
    const [first, second] = store.habits();
    store.setDoneToday(first.id, true);
    expect(store.habits()[1]).toBe(second);
  });

  it('removes a habit’s streak from storage with the habit', () => {
    const storage = createMemoryStorage();
    const store = createStore(storage);
    store.add('Drink water');
    store.add('Read');
    store.setDoneToday(store.habits()[0].id, true);
    store.remove(store.habits()[0].id);
    const saved = JSON.parse(storage.getItem(STORAGE_KEY)!).habits as Habit[];
    expect(saved.map((habit) => habit.name)).toEqual(['Read']);
    expect(saved[0].streak).toEqual(EMPTY_STREAK);
  });

  it('keeps the new streak on screen and reports a failed save', () => {
    const storage = createMemoryStorage();
    const store = createStore(storage);
    store.add('Drink water');
    storage.shouldFailWrites = true;
    store.setDoneToday(store.habits()[0].id, true);
    expect(store.habits()[0].streak.current).toBe(1);
    expect(store.saveFailed()).toBe(true);
  });

  it('ticks with the page-load date when the page stays open past midnight', () => {
    const store = createStore(createMemoryStorage());
    store.add('Drink water');
    vi.setSystemTime(day(19));
    store.setDoneToday(store.habits()[0].id, true);
    expect(store.habits()[0].streak.lastDate).toBe('2026-12-18');
  });

  it('upgrades version-2 data at start-up and saves it back as version 3', () => {
    const storage = createMemoryStorage();
    const old = { id: 'h1', name: 'Drink water', createdAt: day(1).toISOString() };
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 2,
        lastUsedAt: day(18).toISOString(),
        habits: [{ ...old, completedDates: ['2026-12-16', '2026-12-17'] }],
      }),
    );
    const store = createStore(storage);
    expect(store.habits()[0].streak).toMatchObject({ current: 2, longest: 2, lastDate: '2026-12-17' });
    expect(JSON.parse(storage.getItem(STORAGE_KEY)!).version).toBe(3);
  });
});
```

- [ ] **Step 2: Run to verify it fails** — `npm test -- --watch=false --include src/app/habits/habit-store.spec.ts`. Expected: FAIL (lapsed streak not reset, tick does not change `streak`).
- [ ] **Step 3: Implement in `habit-store.ts`.**
  - Constructor: after `loadHabits(this.storage, new Date())`, map each habit to `{ ...habit, streak: refreshForToday(habit.streak, this.today()) }` before `this.habitList.set(...)`; the existing "save when not empty" stays, so the refreshed numbers are saved.
  - `setDoneToday(id: string, isDone: boolean): void`: in the existing record replacement add `streak: isDone ? checkToday(habit.streak, today) : uncheckToday(habit.streak, today)` next to `completedDates`. The unknown-id early return, the single `save()` and the `saveFailed` behaviour stay as they are.
- [ ] **Step 4: Run to verify it passes** — same command, then the whole suite `npm test -- --watch=false`. Expected: PASS.
- [ ] **Step 5: Commit**

```bash
git add src/app/habits/habit-store.ts src/app/habits/habit-store.spec.ts
git commit -m "feat(habits): keep each habit's streak up to date in the store"
```

### Task 6 [SampleRepoAIDLC_FE]: Streak line in `HabitRow`, page test, README

**Files:**

- Modify: `src/app/habits/habit-row.ts`, `src/app/habits/habit-row.html`, `README.md`
- Test: `src/app/habits/habit-row.spec.ts`, `src/app/habits/habits-page.spec.ts`

**Interfaces:**

- Consumes: `Habit.streak` (Task 4), the store behaviour of Task 5 (through `HabitsPage`).
- Produces: a protected `streakText` `computed` on `HabitRow` returning `Current streak: <n> <day|days> · Longest: <m> <day|days>`; no new input or output; `HabitsPage` unchanged.

- [ ] **Step 1: Write the failing row tests** — in `habit-row.spec.ts` (import `HabitStreak` from `./streak`; add a helper `streakLine(fixture)` returning `fixture.nativeElement.querySelector('p.text-gray-500')`):

```ts
function withStreak(current: number, longest: number): Habit {
  const streak: HabitStreak = { current, longest, lastDate: null, beforeLast: null };
  return { ...HABIT, streak };
}

it('shows the current and longest streak under the name', async () => {
  const fixture = await createRow(withStreak(3, 5));
  expect(streakLine(fixture).textContent?.trim()).toBe('Current streak: 3 days · Longest: 5 days');
});

it.each([
  [1, 1, 'Current streak: 1 day · Longest: 1 day'],
  [0, 0, 'Current streak: 0 days · Longest: 0 days'],
  [1, 2, 'Current streak: 1 day · Longest: 2 days'],
])('words %i and %i as "%s"', async (current, longest, expected) => {
  const fixture = await createRow(withStreak(current, longest));
  expect(streakLine(fixture).textContent?.trim()).toBe(expected);
});

it('shows the streak line after the name, in small grey text, with no live region', async () => {
  const fixture = await createRow(withStreak(3, 5));
  const line = streakLine(fixture);
  expect(line.classList.contains('text-sm')).toBe(true);
  expect(line.getAttribute('aria-live')).toBeNull();
  expect(nameElement(fixture).compareDocumentPosition(line)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
});

it('does not strike through the streak line when the habit is done', async () => {
  const line = streakLine(await createRow(withStreak(3, 5), true));
  expect(line.classList.contains('line-through')).toBe(false);
});
```

  The existing checkbox, name and delete tests stay and must keep passing.
- [ ] **Step 2: Write the failing page test** — in `habits-page.spec.ts` (import `HabitStreak`), a new `describe('showing streaks')` that uses the same `beforeEach(() => vi.setSystemTime(new Date(2026, 11, 18, 9, 0)))` / `afterEach(() => vi.useRealTimers())` as `describe('checking off habits')`:

```ts
function rowText(fixture: ComponentFixture<HabitsPage>, habitName: string): string {
  const rows: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('li'));
  return rows.find((candidate) => candidate.textContent?.includes(habitName))!.textContent!;
}

function seedRun(storage: MemoryStorage): void {
  const streak: HabitStreak = { current: 2, longest: 2, lastDate: '2026-12-17', beforeLast: null };
  saveHabits(
    storage,
    [{ ...habit('Drink water'), completedDates: ['2026-12-16', '2026-12-17'], streak }, habit('Read')],
    new Date(),
  );
}

it('updates the clicked habit’s streak line at once and leaves the others (AC5)', async () => {
  const { fixture } = await createPage([], seedRun);
  expect(rowText(fixture, 'Drink water')).toContain('Current streak: 2 days · Longest: 2 days');
  rowCheckbox(fixture, 'Drink water').click();
  await fixture.whenStable();
  expect(rowText(fixture, 'Drink water')).toContain('Current streak: 3 days · Longest: 3 days');
  expect(rowText(fixture, 'Read')).toContain('Current streak: 0 days · Longest: 0 days');
});

it('puts the streak line back when the box is unticked', async () => {
  const { fixture } = await createPage([], seedRun);
  rowCheckbox(fixture, 'Drink water').click();
  await fixture.whenStable();
  rowCheckbox(fixture, 'Drink water').click();
  await fixture.whenStable();
  expect(rowText(fixture, 'Drink water')).toContain('Current streak: 2 days · Longest: 2 days');
});
```

  (`rowCheckbox` and `createPage` are the existing file-level helpers of that spec.)
- [ ] **Step 3: Run to verify they fail** — `npm test -- --watch=false --include src/app/habits/habit-row.spec.ts --include src/app/habits/habits-page.spec.ts`. Expected: FAIL (no `p.text-gray-500`, no streak text).
- [ ] **Step 4: Implement.**
  - `habit-row.ts`: add `computed` to the `@angular/core` import, then a module-level `formatDays(count: number): string` (`1 day`, otherwise `<n> days`) and `protected readonly streakText = computed(() => ...)` built from `this.habit().streak` as `Current streak: ${formatDays(current)} · Longest: ${formatDays(longest)}`.
  - `habit-row.html`: wrap the name `<span>` and a new `<p class="text-sm text-gray-500">{{ streakText() }}</p>` in one `<div class="min-w-0">` that replaces the bare `<span>` inside the `flex min-w-0 items-center gap-2` container, so the line sits under the name next to the checkbox. Interpolation only; the checkbox, the name span (with its done classes) and the delete block are unchanged.
  - `README.md`, "About your data": after TASK-3's sentence "Check-offs are saved with each habit, by your device's local date, and are deleted together with it." and before "Nothing is sent to a server.", add the sentence "Each habit's current and longest streak are saved with it, and are deleted together with it."
- [ ] **Step 5: Run to verify they pass** — same command. Expected: PASS.
- [ ] **Step 6: Run every check before the PR (ANG-11, ANG-12)** — `npm test -- --watch=false`, `npm run lint`, `npm run build`, `npx prettier --check .`. Expected: all pass. Fix formatting with `npx prettier --write src README.md` if needed, then re-run.
- [ ] **Step 7: Commit**

```bash
git add src/app/habits/habit-row.ts src/app/habits/habit-row.html src/app/habits/habit-row.spec.ts \
  src/app/habits/habits-page.spec.ts README.md
git commit -m "feat(habits): show each habit's current and longest streak"
```

## Self-review notes

- **Spec coverage:** behaviour section (line wording, singular, instant update, exact undo, lapse, future date, upgrade, delete) → Tasks 2, 3, 5, 6; Interfaces (format, `previousDateKey`, `streak.ts`, `Habit`, `HabitStore`, `HabitRow`, `HabitsPage` unchanged) → Tasks 1–6; Testing section's per-file lists → the tests above; AC1–AC7 → Tasks 3 (counting, boundaries), 5 (tick, multi-day), 6 (display); README → Task 6; checks before a PR → Task 6 Step 6.
- **Type consistency:** `StreakSnapshot`, `HabitStreak`, `EMPTY_STREAK`, `checkToday`, `uncheckToday`, `refreshForToday`, `countStreak`, `previousDateKey` are used with the same names and parameter order everywhere.
- **Base merge (TASK-3, `73809d2`) and design impact:** every interface the design builds on exists in the merged code with the names and signatures the design uses (`toLocalDateKey`, `Habit.completedDates`, version-2 format with the version-1 migration, `HabitStore.today` / `isDoneToday` / `setDoneToday`, `HabitRow`'s `isDone` input). No design impact: the design needed no amendment. Only plan details were fixed against the merged code (listed in the Prerequisite section above).
- **Plan note:** a stale `beforeLast` on a streak whose last tick is yesterday is harmless, because `uncheckToday` only reads it when `lastDate` is today, and every tick replaces it.
