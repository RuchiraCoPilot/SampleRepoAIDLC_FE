# Habit check-off — design

## Summary for product

**What the customer can do**
- Tick off each habit they did today, straight from the habit list.
- Untick a habit if they ticked it by mistake.

**What they'll see**
- Under the "Habits" heading, today's date, e.g. "Today: Friday, December 18, 2026".
- A tick box in front of each habit's name.
- A ticked habit's name turns grey with a line through it, so it's easy to see what's still left for today.
- Ticking one habit leaves every other habit as it was.
- After a reload, today's ticks are still there.
- On a new day every box starts unticked, and earlier days' ticks are still kept (for the streak and calendar features to come).
- If the browser won't let the app save, the existing message appears: "Couldn't save your habits in this browser — changes will be lost on reload." The tick stays on screen.

**Rules and limits**
- "Today" is the date on the person's own device, not a worldwide clock.
- "Today" is the date the page was opened on. If the page stays open past midnight, it keeps showing that date and a tick still counts for it; reloading the page moves it to the new day.
- Only today can be ticked or unticked.
- Deleting a habit also deletes all its ticks.
- Ticking a box counts as using the app, so it restarts the 365-day clock after which unused saved habits are cleared.
- Habits saved before this change are kept, with no ticks.
- The tick boxes work by keyboard, and screen readers announce each one as "Done today: <habit name>".

**Not included**
- Ticking or changing past or future days.
- Streaks and the calendar view (separate stories).
- Habits that aren't daily (e.g. 3 times a week).
- The page updating itself at midnight.

**Decisions that affect the product**
- A ticked habit is shown greyed out with a line through its name, not just a ticked box.
- Today's date is written out in full, in US English.
- A page left open past midnight keeps recording for the date it shows until it's reloaded.
- Every past tick is kept for as long as the habit exists (and the app is used at least once a year).

## Context

TASK-2 built a small Angular 22 app (standalone, zoneless, `OnPush`, signals) where a person adds and deletes habits, saved in the browser's localStorage. This story adds checking habits off for today. It is a learning project, so the code stays simple and readable.

What exists today, in `src/app/habits/`:
- `habit.ts` — `Habit = { id, name, createdAt }`.
- `habit-storage.ts` — one localStorage key, `habit-tracker`, holding `{ "version": 1, "lastUsedAt", "habits": [...] }`. `loadHabits` returns `[]` for anything that isn't exactly that shape and version, and clears data unused for more than 365 days. `saveHabits` returns `false` instead of throwing.
- `habit-store.ts` — `HabitStore`, the only code that touches storage. It holds `habits` and `saveFailed` signals, and re-saves at start-up to restart the 365-day clock.
- `habits-page`, `add-habit-form`, `habit-row` — small standalone components. `habit-row` has the inline "Delete "<name>"? Yes / No" confirmation.

Two constraints carry over from the TASK-2 design (`docs/specs/TASK-2-habit-list-app-design.md`), this repo's own Project Context:
- check-off history must live inside each habit's record, so deleting a habit deletes it;
- a change to the saved shape must bump `version` and migrate older data. The loader rejects any other version, so without a migration everyone would lose their habits.

## Repos

| Order | Repo | What changes |
|---|---|---|
| 1 | SampleRepoAIDLC_FE | A "done today" checkbox per habit, today's date on the page, completed dates stored per habit (saved format version 2, migrating version 1), unit tests. Carries this design and the plan. |

## Decisions made during design

| Decision | Choice | Why |
|---|---|---|
| Where check-offs are stored | A `completedDates` list on each habit, in the existing saved value (approach A) | Delete removes them with no extra code (AC6); fewest moving parts; what the TASK-2 design asked for. Human's choice over a separate map in the same value (B) or a separate key and service (C). |
| Date format stored | `"YYYY-MM-DD"` built from the browser's **local** year, month and day | The ticket defines "today" as the local calendar date; `toISOString()` would give the UTC date. |
| Saved format version | `version: 2`; version-1 data is migrated by adding `completedDates: []` to each habit | Existing users keep their habits (the loader rejects unknown versions). |
| Invalid `completedDates` in saved data | Treated like any other unreadable data: no habits, with a warning | Same rule as TASK-2's existing loader; my call, accepted. |
| Old dates | Never pruned | Streaks and the calendar need them; about 11 bytes per habit per checked day. My call, accepted. |
| What "today" is | The local date when the store was created (page load), held in a signal | The screen and what gets saved always agree; the ticket says a reload after midnight shows the new day. My call, accepted. |
| Done look | Ticked native checkbox, name greyed with a line through it | Easy to see what's left; my call, accepted. |
| Date shown | "Today: " + Angular `DatePipe` `fullDate` (default `en-US` locale), e.g. "Today: Friday, December 18, 2026" | Built in, no new dependency; my call, accepted. |
| Checkbox label | Accessible name "Done today: <habit name>" | ANG-09 (labelled, keyboard operable). |
| Save failure | Reuse the existing `saveFailed` message; the tick stays on screen | Consistent with TASK-2. |
| Expiry (WEB-55) | Unchanged: the whole saved value clears after 365 days unused; a toggle saves, so it restarts the clock | Completion dates sit inside the habits, so they share the existing expiry. |
| Sensitivity (WEB-53, DATA-03) | Completion dates are non-sensitive UI state: not encrypted, no retention period of their own | No PII, secrets or regulated data. |

## Interfaces

None between repos: only `SampleRepoAIDLC_FE` is touched, and the app calls no backend. These are the in-app interfaces the plan and code must follow, all under `src/app/habits/`.

**Saved format** (localStorage key `habit-tracker`, owned by `habit-storage.ts`):

```json
{
  "version": 2,
  "lastUsedAt": "2026-12-18T09:00:00.000Z",
  "habits": [
    {
      "id": "3f1c…",
      "name": "Drink water",
      "createdAt": "2026-12-17T12:00:00.000Z",
      "completedDates": ["2026-12-17", "2026-12-18"]
    }
  ]
}
```

- `completedDates`: unique strings matching `^\d{4}-\d{2}-\d{2}$`, local calendar dates, in the order they were checked. A new habit starts with `[]`.
- `STORAGE_VERSION = 2`. `loadHabits(storage, now)` accepts version 2 as is. It also accepts version 1 (habits without `completedDates`) and returns those habits with `completedDates: []`. Any other version, a `completedDates` that is missing on version 2, isn't an array, or holds anything that isn't a date key → treated as unreadable (`[]` plus the existing `console.warn`, which never contains habit names). Expiry is unchanged. `saveHabits` always writes version 2.

**`local-date.ts`** (new, plain TypeScript, no Angular):
- `toLocalDateKey(date: Date): string` — `YYYY-MM-DD` from `getFullYear()`, `getMonth() + 1` and `getDate()`, zero-padded. Never `toISOString()`.

**`habit.ts`**:
- `Habit = { id: string; name: string; createdAt: string; completedDates: string[] }`.

**`HabitStore`** (`habit-store.ts`), in addition to what exists:
- `today: Signal<string>`: the local date key, set once when the store is created, read-only.
- `isDoneToday(habit: Habit): boolean` — whether `habit.completedDates` contains `today()`.
- `setDoneToday(id: string, isDone: boolean): void` — adds `today()` to that habit's `completedDates` when `isDone` and it isn't already there, or removes it when `!isDone`. It replaces only that habit's record (other habits keep the same objects), saves, and sets `saveFailed` from the result. An unknown `id` does nothing.
- `add()` creates habits with `completedDates: []`. `remove(id)` is unchanged: the dates go with the record.

**`HabitRow`** (`habit-row.ts` / `.html`):
- New input `isDone: boolean` (required) and new output `doneChange: boolean`.
- A native `<input type="checkbox">` before the name, `[checked]="isDone()"`, with the accessible name "Done today: <name>" (e.g. `aria-label`). On change it emits `doneChange` with the box's new checked state.
- When `isDone()`, the name gets Tailwind `line-through text-gray-500`. The name is still rendered with interpolation only (ANG-10).
- The delete button and its confirmation are unchanged.

**`HabitsPage`** (`habits-page.ts` / `.html`):
- Under the `<h1>`: `<p>Today: {{ store.today() | date: 'fullDate' }}</p>`. The date key is turned back into a local `Date` for the pipe; keep that inside the store or a small helper in `local-date.ts`, never by parsing `"YYYY-MM-DD"` with `new Date(string)`, which reads it as UTC.
- Each row: `[isDone]="store.isDoneToday(habit)"` and `(doneChange)="store.setDoneToday(habit.id, $event)"`.

## Testing

All through `ng test` (Vitest with jsdom), with the in-memory `Storage` from `testing/memory-storage.ts` provided through `HABIT_STORAGE`, and `vi.useFakeTimers()` / `vi.setSystemTime()`. **Fixed test dates are built in local time** (e.g. `new Date(2026, 11, 18, 9, 0)`), so date keys are the same in every timezone. No test touches the real `localStorage` or depends on another test.

- **`local-date.spec.ts`** — a morning date → `"2026-12-18"`; 23:59 local → still the same day; single-digit month and day are zero-padded (`"2026-01-05"`).
- **`habit-storage.spec.ts`** (existing cases updated to version 2):
  - a version-2 round-trip keeps `completedDates`;
  - version-1 data loads with `completedDates: []` on every habit and keeps names, ids and `createdAt`;
  - version 3, a missing or non-array `completedDates` on version 2, and a non-date entry → `[]` plus a warning without habit names;
  - `saveHabits` writes `version: 2`; the expiry cases still pass.
- **`habit-store.spec.ts`**:
  - `today()` equals the fake clock's local date key;
  - `setDoneToday(id, true)` makes `isDoneToday` true and persists it (AC1);
  - `setDoneToday(id, false)` makes it false and persists it (AC2);
  - checking twice stores the date once;
  - checking one habit leaves the others' `completedDates` unchanged (AC5);
  - a new store on the same storage still shows today as done (AC3);
  - check on day 1, then move the fake clock to day 2 and create a new store: not done today, and day 1's date is still stored (AC4);
  - removing a habit leaves no trace of its dates in storage (AC6);
  - an unknown id changes nothing;
  - a failing save sets `saveFailed` and keeps the tick;
  - start-up migrates version-1 data and saves it back as version 2.
- **`habit-row.spec.ts`**:
  - the checkbox has the accessible name "Done today: <name>" and reflects `isDone`;
  - clicking it emits `doneChange` with `true`, then `false`;
  - the done style is applied only when done;
  - existing delete tests still pass.
- **`habits-page.spec.ts`**:
  - shows "Today: Friday, December 18, 2026" for the fake date;
  - clicking a habit's checkbox ticks it and leaves the others unticked (AC1, AC5);
  - clicking again unticks it (AC2);
  - the save-failed message appears when a toggle can't be saved.
- **AC7:** the cases above cover checking, unchecking, persisting and the day rollover with a fixed test date.
- **Checks before a PR** (ANG-11, ANG-12): `npm test`, `npm run lint`, `npm run build` and `npx prettier --check .` all pass.
- **README:** "About your data" mentions that check-offs are saved with the habits and are deleted with them.

## Out of scope

- Ticking or editing past or future days.
- Streaks and the calendar heatmap (separate stories).
- Habits that aren't daily.
- Refreshing the page or the date automatically at midnight.
- Choosing the date format or locale.
- Pruning old completion dates.
- Any backend, accounts or syncing between devices.
