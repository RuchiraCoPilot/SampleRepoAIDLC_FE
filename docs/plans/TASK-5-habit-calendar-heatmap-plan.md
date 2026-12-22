# Habit calendar heatmap Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a Calendar page to the Angular habit tracker that shows the last 12 weeks (84 days, ending today) as a GitHub-style heatmap, for all habits together (four shades) or for one chosen habit (done / not done), with a details line, a legend and an arrow-key grid.

**Architecture:** `App` becomes a shell (a `Habits | Calendar` nav plus `<router-outlet />`) with routes in a new `app.routes.ts`. All grid and label logic is plain TypeScript with no Angular (`heatmap-grid.ts`, `heatmap-labels.ts`, plus `shiftDateKey` in `local-date.ts`) and is unit-tested against a fixed date. A new `HeatmapPage` only reads `HabitStore.habits()` / `today()` through `computed` signals and turns that into a `<table role="grid">` with a roving tabindex. Nothing new is stored, so the saved format and `HabitStore` do not change.

**Tech Stack:** Angular 22 (standalone, zoneless, `OnPush`, signals, `@angular/router`), TypeScript `~6.0` strict, Tailwind CSS 4, Vitest + jsdom through `ng test`, angular-eslint, Prettier. No new packages.

**Spec:** `docs/specs/TASK-5-habit-calendar-heatmap-design.md` (approved at commit `e2e58087f4b89b76f49a6edb2133ac89de961621`)

## Global Constraints

Every task's requirements include these (values copied from the design; the repo has no `CLAUDE.md` or `.claude/` folder, so its Project Context is its README and the earlier `docs/specs/TASK-2-habit-list-app-design.md` / `docs/plans/TASK-2-habit-list-app-plan.md`; its file names are kebab-case, which takes precedence over the camelCase file-name rule in `.claude/conventions/design/architecture-conventions.md`).

- The grid always covers exactly 84 days (`HEATMAP_DAYS = 84`), ending on `HabitStore.today()` (never `new Date()` in the page). Weeks start on Monday: row 0 = Monday … row 6 = Sunday; columns are weeks, oldest on the left; slots before the first day and after today are blank (`null`).
- Shade levels: `0` none; `1` = 1 up to half of the habits; `2` = more than half but not all; `3` = all. `levelForCount(done, total)`: `0` when `done <= 0` or `total <= 0`; `3` when `done >= total`; `2` when `done * 2 > total`; `1` otherwise. One habit chosen: done = level `3`, not done = level `0`. Shade classes, one constant map: `0: 'bg-gray-200'`, `1: 'bg-green-200'`, `2: 'bg-green-400'`, `3: 'bg-green-700'`. Today's square also has `ring-2 ring-gray-900`.
- Total for "all habits" is the habits that exist now; a habit added recently counts as not done on earlier days; deleted habits don't count.
- Date arithmetic goes through `localDateKeyToDate` and `new Date(year, month, day + n)` then `toLocalDateKey`; never `new Date("YYYY-MM-DD")` (parses as UTC), never `toISOString()`, never 24-hour steps (daylight-saving days).
- Exact copy: heading `Calendar`; line `Last 12 weeks`; picker label `Show` with options `All habits` then each habit in list order (name by interpolation only, ANG-10); weekday labels `Mon`, `Wed`, `Fri` on rows 0, 2, 4 and nothing on the other rows; grid `aria-label="Habit calendar, last 12 weeks"`; legend `None`, `Some`, `Most`, `All` (all habits) or `Not done`, `Done` (one habit); empty state `Nothing to show yet. Add a habit on the Habits page to see your calendar.` with `Habits page` a link to `/`, and no picker, grid, details line or legend.
- Day text: cell `aria-label` = `formatDate(date, 'EEEE, MMMM d, y', 'en-US')` + `': '` + text, e.g. `Tuesday, December 22, 2026: 3 of 4 habits done`; details line uses `'EEE, MMM d, y'`, e.g. `Tue, Dec 22, 2026: 3 of 4 habits done`. Text is `describeCount(done, total)` for all habits (`"<done> of <total> habits done"`, `habit` when total is 1) or `describeHabitDay(name, isDone)` (`"<name> done"` / `"<name> not done"`) for one habit.
- The details line is plain text, not `aria-live`; there is no native `title` tooltip; month labels are not shown; clicking a day does nothing; the "Show" choice is held in the page and is not saved.
- Keyboard: one Tab stop (roving tabindex, `0` on the focused day, starting on today, `-1` on the rest); `ArrowUp` −1 day, `ArrowDown` +1, `ArrowLeft` −7, `ArrowRight` +7; stops at the first and last day; arrow keys call `preventDefault()`; every other key, Tab included, is left alone.
- Routes: `''` → `HabitsPage` (title `Habits`), `calendar` → `HeatmapPage` (title `Calendar`), `**` → redirect to `''`. Nav `aria-label="Main"`; the current link has `aria-current="page"` and is also bold and underlined; nav uses `mx-auto max-w-xl px-6`.
- Saved data, `Habit`, `HabitStore` and `habit-storage.ts` are unchanged (no version bump); nothing new is stored (WEB-52, WEB-53, WEB-55 unchanged).
- Standalone components, every component `OnPush`, signals for local state, Tailwind utility classes only, logic in plain functions outside components (ANG-02, ANG-04, ANG-14); no `any`, no `console.log`, booleans prefixed `is`/`has`/`should`, constants `UPPER_SNAKE_CASE`, at most 3 parameters and about 30 lines per function, bracket access on index signatures (`noPropertyAccessFromIndexSignature` is on).
- Tests: `ng test` (Vitest, jsdom), `TestBed`, specs next to the code, the in-memory `Storage` from `src/app/habits/testing/memory-storage.ts` provided through `HABIT_STORAGE`; fixed dates are built in local time (`new Date(2026, 11, 22, 9, 0)`, a Tuesday) so results are the same in every timezone; no test touches the real `localStorage` or depends on another test.
- Before a PR: `npm test`, `npm run lint`, `npm run build` and `npx prettier --check .` all pass (ANG-11, ANG-12). Commit messages follow Conventional Commits (`type(scope): subject`).

## Review Focus

Inputs and conditions the design implies but no acceptance criterion exercises, most likely first. Each has its test in the task that owns the code.

- A habit's saved dates include days outside the 84-day window (older than 12 weeks, or in the future): no square changes and nothing throws (Task 4).
- An arrow key pressed with Alt, Ctrl, Meta or Shift (Alt+Left is the browser's Back) is left to the browser: no focus move, no `preventDefault()` (Task 5).
- Unreadable saved data or no habits at all shows the empty state, not an empty grid and not an error (Task 4).
- A habit name containing HTML (`<b>Read</b>`) shows as plain text in the picker, the squares' labels and the details line (Tasks 4 and 5).
- Switching back from one habit to "All habits" restores the four shades and the four-item legend, and a single existing habit gives only shades 0 and 3 (Task 4).

## Repo map

| Order | Repo               | Tasks | What changes                                                                                                                                                                                       |
| ----- | ------------------ | ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | SampleRepoAIDLC_FE | 1–6   | `shiftDateKey`, pure `heatmap-grid.ts` and `heatmap-labels.ts`, `HeatmapPage` (display, then details line + keyboard), routes + `App` shell + `provideRouter`, `app.spec.ts` rework, README |

## Repo 1: SampleRepoAIDLC_FE

All paths below are relative to the repo root (the app lives at `.`; sources are under `src/app/`). There are no other repos, so nothing crosses a repo boundary. Package check done while planning: this plan adds no package (`formatDate` and `@angular/router` are already dependencies), so no registry or license check applies and `package.json` / `package-lock.json` do not change. No task produces build output or secret files, so `.gitignore` does not change. Run one spec with `npm test -- --watch=false --include src/app/<path>.spec.ts`; run everything with `npm test -- --watch=false`. Before each commit run `npx prettier --write <the files the task touched>`.

### Task 1 [SampleRepoAIDLC_FE]: `shiftDateKey`

**Files:**

- Modify: `src/app/habits/local-date.ts`
- Test: `src/app/habits/local-date.spec.ts`

**Interfaces:**

- Consumes: `localDateKeyToDate(key: string): Date`, `toLocalDateKey(date: Date): string` (same file).
- Produces: `shiftDateKey(key: string, days: number): string` — the local date key `days` days after `key` (negative for before). `previousDateKey` stays as it is.

- [ ] **Step 1: Write the failing tests** — add `shiftDateKey` to the spec's import and append inside the existing `describe`:

```ts
it.each([
  ['2026-12-22', -83, '2026-09-30'],
  ['2026-12-22', 0, '2026-12-22'],
  ['2026-12-31', 1, '2027-01-01'],
  ['2028-03-01', -1, '2028-02-29'],
  ['2026-03-04', 7, '2026-03-11'],
  ['2026-03-07', 2, '2026-03-09'], // US daylight-saving start is 2026-03-08
  ['2026-03-28', 2, '2026-03-30'], // EU daylight-saving start is 2026-03-29
  ['2026-10-24', 2, '2026-10-26'], // EU daylight-saving end is 2026-10-25
  ['2026-10-31', 2, '2026-11-02'], // US daylight-saving end is 2026-11-01
])('shifts %s by %i days to %s', (key, days, expected) => {
  expect(shiftDateKey(key, days)).toBe(expected);
});
```

- [ ] **Step 2: Run to verify it fails** — `npm test -- --watch=false --include src/app/habits/local-date.spec.ts`. Expected: FAIL, `shiftDateKey` is not exported.
- [ ] **Step 3: Implement `export function shiftDateKey(key: string, days: number): string` in `local-date.ts`** — `localDateKeyToDate(key)`, then `toLocalDateKey(new Date(date.getFullYear(), date.getMonth(), date.getDate() + days))`, with a one-line doc comment saying why (same reason as `previousDateKey`).
- [ ] **Step 4: Run to verify it passes** — same command. Expected: PASS (all earlier `local-date` tests too).
- [ ] **Step 5: Commit**

```bash
git add src/app/habits/local-date.ts src/app/habits/local-date.spec.ts
git commit -m "feat(local-date): add shiftDateKey"
```

### Task 2 [SampleRepoAIDLC_FE]: Pure grid logic — `heatmap-grid.ts`

**Files:**

- Create: `src/app/heatmap/heatmap-grid.ts`
- Test: `src/app/heatmap/heatmap-grid.spec.ts`

**Interfaces:**

- Consumes: `shiftDateKey`, `localDateKeyToDate` (`../habits/local-date`), `Habit` (`../habits/habit`).
- Produces (no Angular, no side effects):
  - `export const HEATMAP_DAYS = 84`
  - `export type HeatLevel = 0 | 1 | 2 | 3`
  - `buildHeatmapDays(today: string): string[]` — the 84 keys from `shiftDateKey(today, -83)` to `today`, oldest first.
  - `weekdayIndex(key: string): number` — `0` = Monday … `6` = Sunday, `(localDateKeyToDate(key).getDay() + 6) % 7`.
  - `buildHeatmapRows(today: string): (string | null)[][]` — 7 rows (Monday first), one entry per week column; an entry is the day's key or `null`.
  - `countDoneOn(date: string, habits: readonly Habit[]): number` — how many of `habits` have `date` in `completedDates`.
  - `levelForCount(done: number, total: number): HeatLevel` — the rule in Global Constraints.

- [ ] **Step 1: Write the failing tests** in `heatmap-grid.spec.ts` (name the constant `TODAY = '2026-12-22'`; a helper `habitDone(name: string, completedDates: string[]): Habit` returning `{ id: name, name, createdAt: '2026-12-01T00:00:00.000Z', completedDates, streak: EMPTY_STREAK }`):
  - `buildHeatmapDays`: for `TODAY` returns 84 unique keys, ascending, first `'2026-09-30'`, last `'2026-12-22'`; for `'2027-01-03'` (crosses a year end and both daylight-saving ends) returns 84 keys, first `'2026-10-12'`, last `'2027-01-03'`, and every key's `weekdayIndex` is the previous key's plus one modulo 7.
  - `weekdayIndex`: `'2026-12-21'` → `0`, `'2026-12-22'` → `1`, `'2026-12-27'` → `6`.
  - `buildHeatmapRows(TODAY)`: 7 rows of 13 entries each; column 0 is `[null, null, '2026-09-30', '2026-10-01', '2026-10-02', '2026-10-03', '2026-10-04']`; column 12 is `['2026-12-21', '2026-12-22', null, null, null, null, null]`; the non-null entries flattened and sorted equal `buildHeatmapDays(TODAY)` (AC1: every day exactly once).
  - `buildHeatmapRows('2026-12-27')` (a Sunday): 7 rows of 12 entries, no `null` anywhere, `rows[0][0] === '2026-10-05'`, `rows[6][11] === '2026-12-27'`.
  - `countDoneOn`: with `habitDone('Read', ['2026-12-22', '2026-12-21'])`, `habitDone('Run', ['2026-12-22'])`, `habitDone('Write', [])`: `'2026-12-22'` → 2, `'2026-12-21'` → 1, `'2026-12-20'` → 0; no habits → 0.
  - `levelForCount` via `it.each` over `[done, total, level]`: `[0,4,0] [1,4,1] [2,4,1] [3,4,2] [4,4,3] [1,1,3] [0,1,0] [1,2,1] [2,3,2] [0,0,0]`.
- [ ] **Step 2: Run to verify it fails** — `npm test -- --watch=false --include src/app/heatmap/heatmap-grid.spec.ts`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement `heatmap-grid.ts`** with the signatures above. `buildHeatmapRows`: let `leading = weekdayIndex(first day)`, `columns = Math.ceil((leading + HEATMAP_DAYS) / 7)`, and `rows[row][column]` = `days[column * 7 + row - leading]`, or `null` when that index is below 0 or at/after `HEATMAP_DAYS`. Name `7` as `DAYS_PER_WEEK`.
- [ ] **Step 4: Run to verify it passes** — same command. Expected: PASS.
- [ ] **Step 5: Commit**

```bash
git add src/app/heatmap/heatmap-grid.ts src/app/heatmap/heatmap-grid.spec.ts
git commit -m "feat(heatmap): add pure 84-day grid and shade level logic"
```

### Task 3 [SampleRepoAIDLC_FE]: Label text — `heatmap-labels.ts`

**Files:**

- Create: `src/app/heatmap/heatmap-labels.ts`
- Test: `src/app/heatmap/heatmap-labels.spec.ts`

**Interfaces:**

- Consumes: nothing.
- Produces (no Angular):
  - `describeCount(done: number, total: number): string` — `"<done> of <total> habits done"`, with `habit` instead of `habits` when `total` is 1.
  - `describeHabitDay(name: string, isDone: boolean): string` — `"<name> done"` or `"<name> not done"`.

- [ ] **Step 1: Write the failing tests** in `heatmap-labels.spec.ts`: `describeCount(3, 4)` → `'3 of 4 habits done'`; `describeCount(1, 1)` → `'1 of 1 habit done'`; `describeCount(0, 4)` → `'0 of 4 habits done'`; `describeCount(0, 1)` → `'0 of 1 habit done'`; `describeHabitDay('Read', true)` → `'Read done'`; `describeHabitDay('Read', false)` → `'Read not done'`.
- [ ] **Step 2: Run to verify it fails** — `npm test -- --watch=false --include src/app/heatmap/heatmap-labels.spec.ts`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement both functions in `heatmap-labels.ts`** (plain string building).
- [ ] **Step 4: Run to verify it passes** — same command. Expected: PASS.
- [ ] **Step 5: Commit**

```bash
git add src/app/heatmap/heatmap-labels.ts src/app/heatmap/heatmap-labels.spec.ts
git commit -m "feat(heatmap): add day label text helpers"
```

### Task 4 [SampleRepoAIDLC_FE]: `HeatmapPage` — picker, grid, shades, legend, empty state

**Files:**

- Create: `src/app/heatmap/heatmap-page.ts`, `src/app/heatmap/heatmap-page.html`
- Test: `src/app/heatmap/heatmap-page.spec.ts`

**Interfaces:**

- Consumes: `HabitStore` (`habits()`, `today()`, `setDoneToday(id, isDone)`) from `../habits/habit-store`; `Habit`; `localDateKeyToDate`; Task 2's `buildHeatmapRows`, `countDoneOn`, `levelForCount`, `HeatLevel`; Task 3's `describeCount`, `describeHabitDay`; `formatDate` from `@angular/common`.
- Produces: `export class HeatmapPage` (`selector: 'app-heatmap-page'`, `OnPush`, `templateUrl: './heatmap-page.html'`, imports `RouterLink`) with
  - `protected readonly selectedHabitId = signal('')` (`''` = all habits);
  - `selectedHabit` (`computed<Habit | null>`): the habit with that id, else `null` (a missing id counts as all habits);
  - `rows` (`computed`): `{ weekdayLabel: string; cells: (HeatmapCell | null)[] }[]` where `HeatmapCell = { date: string; level: HeatLevel; label: string; isToday: boolean }`, built from `buildHeatmapRows(store.today())` — level and `label` as in Global Constraints (`label` through a private `describeDay(date: string, dateFormat: string): string` that Task 5 reuses);
  - `legend` (`computed`): `{ level: HeatLevel; text: string }[]`, four items for all habits, `[{0,'Not done'},{3,'Done'}]` for one habit;
  - a protected `cellClasses(cell: HeatmapCell): string` returning the shade class plus the today ring.
  Task 5 adds `focusedDate`, `hoveredDate`, `details` and the keys.

- [ ] **Step 1: Write the failing tests** in `heatmap-page.spec.ts`. Setup: `beforeEach` → `vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(2026, 11, 22, 9, 0));` (only `Date`, so `whenStable()` is not held up by faked timers); `afterEach` → `vi.useRealTimers(); vi.restoreAllMocks();`. A helper `createPage(habits: Habit[], prepare?: (storage: MemoryStorage) => void): Promise<{ fixture: ComponentFixture<HeatmapPage>; storage: MemoryStorage }>` that saves `habits` with `saveHabits(storage, habits, new Date())` (when non-empty), calls `prepare`, configures `TestBed` with `providers: [provideRouter([]), { provide: HABIT_STORAGE, useValue: storage }]`, creates the component and awaits `fixture.whenStable()`. A habit fixture `habit(name, completedDates)` with `id` equal to `name`, `createdAt: new Date().toISOString()` and `streak: EMPTY_STREAK`. Four habits `Read`, `Run`, `Write`, `Stretch`; query helpers `cells()` (`[role="gridcell"]`) and `cellOn(date)` (`[data-date="<date>"]`). Tests:
  - AC1: 84 gridcells with unique `data-date`; the greatest `data-date` is `'2026-12-22'` and that cell's class list contains `ring-2` while no other cell's does; every `tr` has exactly 13 `td`; the `th` texts, trimmed, row by row, are `['Mon', '', 'Wed', '', 'Fri', '', '']`.
  - AC2/AC3 (shades): `Read`+`Run`+`Write`+`Stretch` all done on `'2026-12-20'` → that cell `data-level` `'3'`; three done on `'2026-12-19'` → `'2'`; two done on `'2026-12-18'` → `'1'`; one done on `'2026-12-17'` → `'1'`; none on `'2026-12-16'` → `'0'`.
  - Labels: `cellOn('2026-12-19')` has `aria-label` `'Saturday, December 19, 2026: 3 of 4 habits done'`; `cellOn('2026-12-16')` has `'Wednesday, December 16, 2026: 0 of 4 habits done'`.
  - Picker: the `select`'s option texts are `['All habits', 'Read', 'Run', 'Write', 'Stretch']`.
  - AC4: setting the select to `Read`'s id (`select.value = 'Read'; select.dispatchEvent(new Event('change'))`, then `await fixture.whenStable()`) → exactly the cells on Read's completed dates have `data-level` `'3'`, all others `'0'`; legend texts `['Not done', 'Done']`; `cellOn('2026-12-20')` label `'Sunday, December 20, 2026: Read done'`, `cellOn('2026-12-16')` label `'Wednesday, December 16, 2026: Read not done'` (give Read `'2026-12-20'` and not `'2026-12-16'`).
  - Back to all (Review Focus): choose `Read`, then `''` → levels recompute (the `'2026-12-19'` cell is `'2'` again) and the legend texts are `['None', 'Some', 'Most', 'All']`.
  - One habit only: a single habit done on `'2026-12-20'` → that cell `'3'`, others `'0'`, in the all-habits view (levels 0 and 3 only).
  - AC6: with `Read` not done today, `TestBed.inject(HabitStore).setDoneToday('Read', true)`, `await fixture.whenStable()` → `cellOn('2026-12-22')` `data-level` changes from `'0'` to `'1'` (1 of 4), with no new fixture.
  - AC7: no habits → text contains `'Nothing to show yet. Add a habit on the Habits page to see your calendar.'`, an `a` with text `Habits page` whose `href` attribute is `'/'`, an `h1` `Calendar`, and no `table`, `select` or legend list.
  - Unreadable data (Review Focus): `prepare` sets `storage.setItem(STORAGE_KEY, 'not json')` and `console.warn` is spied with `vi.spyOn(console, 'warn').mockImplementation(() => undefined)` → the empty state shows, no `table`.
  - Out-of-window dates (Review Focus): a habit with `['2026-09-29', '2027-01-05']` → all 84 cells have `data-level` `'0'`, nothing throws.
  - Names as text (Review Focus): a habit named `'<b>Read</b>'` → its option's `textContent` is `'<b>Read</b>'` and the `select` has no `b` descendant; choosing it makes a cell's `aria-label` end with `'<b>Read</b> not done'` (or `done`), with no `b` element in the table.
- [ ] **Step 2: Run to verify it fails** — `npm test -- --watch=false --include src/app/heatmap/heatmap-page.spec.ts`. Expected: FAIL, `./heatmap-page` not found.
- [ ] **Step 3: Implement `heatmap-page.ts` and `heatmap-page.html`.** Constants in the `.ts`: `SHADE_CLASSES` (Global Constraints), `WEEKDAY_LABELS = ['Mon', '', 'Wed', '', 'Fri', '', '']`, `LONG_DATE_FORMAT = 'EEEE, MMMM d, y'`, locale `'en-US'`. `isToday` is `date === store.today()`. Dates become a `Date` only through `localDateKeyToDate`. The template, in two branches on `store.habits().length === 0`, both inside `<main class="mx-auto flex max-w-xl flex-col gap-4 p-6">` with `<h1 class="text-2xl font-bold">Calendar</h1>`:

```html
<!-- empty branch -->
<p>
  Nothing to show yet. Add a habit on the <a routerLink="/" class="underline">Habits page</a> to see
  your calendar.
</p>

<!-- non-empty branch, after the h1 -->
<p>Last 12 weeks</p>
<div class="flex items-center gap-2">
  <label for="heatmap-habit">Show</label>
  <select
    #picker
    id="heatmap-habit"
    class="rounded border border-gray-400 px-2 py-1"
    (change)="selectedHabitId.set(picker.value)"
  >
    <option value="">All habits</option>
    @for (habit of store.habits(); track habit.id) {
      <option [value]="habit.id">{{ habit.name }}</option>
    }
  </select>
</div>
<table role="grid" aria-label="Habit calendar, last 12 weeks" class="border-separate border-spacing-1">
  <tbody>
    @for (row of rows(); track $index) {
      <tr>
        <th scope="row" aria-hidden="true" class="pr-1 text-left text-xs font-normal text-gray-500">
          {{ row.weekdayLabel }}
        </th>
        @for (cell of row.cells; track $index) {
          @if (cell === null) {
            <td></td>
          } @else {
            <td
              role="gridcell"
              class="size-4 rounded-sm focus:outline-2 focus:outline-offset-2 focus:outline-blue-700"
              [class]="cellClasses(cell)"
              [attr.data-date]="cell.date"
              [attr.data-level]="cell.level"
              [attr.aria-label]="cell.label"
            ></td>
          }
        }
      </tr>
    }
  </tbody>
</table>
<ul class="flex flex-wrap gap-4 text-sm">
  @for (item of legend(); track item.level) {
    <li class="flex items-center gap-1">
      <span aria-hidden="true" class="size-4 rounded-sm" [class]="shadeClasses[item.level]"></span>
      {{ item.text }}
    </li>
  }
</ul>
```

  (`shadeClasses` is a `protected readonly` alias of `SHADE_CLASSES`. A `th` whose text is empty keeps its cell so every row has the same shape.)
- [ ] **Step 4: Run to verify it passes** — same command. Expected: PASS. Then `npm run lint`. The template-accessibility rules may flag `role="grid"` on a `<table>` or `role="gridcell"` on a `<td>`; if so, add a one-line `<!-- eslint-disable-next-line <rule name> -->` above the element with the reason (the design fixes this markup, so the markup does not change). Any other lint error is fixed in the code.
- [ ] **Step 5: Commit**

```bash
git add src/app/heatmap/heatmap-page.ts src/app/heatmap/heatmap-page.html src/app/heatmap/heatmap-page.spec.ts
git commit -m "feat(heatmap): add Calendar page with picker, shaded grid, legend and empty state"
```

### Task 5 [SampleRepoAIDLC_FE]: `HeatmapPage` — details line and arrow-key grid

**Files:**

- Modify: `src/app/heatmap/heatmap-page.ts`, `src/app/heatmap/heatmap-page.html`
- Test: `src/app/heatmap/heatmap-page.spec.ts`

**Interfaces:**

- Consumes: Task 4's `HeatmapPage` (`selectedHabit`, private `describeDay(date, dateFormat)`), `shiftDateKey` (Task 1), `HEATMAP_DAYS`.
- Produces on `HeatmapPage`:
  - `protected readonly focusedDate = signal(store.today())` and `protected readonly hoveredDate = signal<string | null>(null)`;
  - `details` (`computed<string>`): `describeDay(hoveredDate() ?? focusedDate(), 'EEE, MMM d, y')`;
  - `protected onKeydown(event: KeyboardEvent): void`.

- [ ] **Step 1: Write the failing tests** (same file and setup as Task 4; seed the four habits so `'2026-12-22'` has 3 of 4 done and `'2026-12-20'` has 4 of 4; a helper `press(el: HTMLElement, key: string, init: KeyboardEventInit = {}): KeyboardEvent` that dispatches `new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })` on `el` and returns the event; `activeDate()` returns `document.activeElement?.getAttribute('data-date')`):
  - Details (AC5): the details `p` (the `p` after the table) starts as `'Tue, Dec 22, 2026: 3 of 4 habits done'`; `mouseenter` on `cellOn('2026-12-20')` (dispatched as `new MouseEvent('mouseenter')`) → `'Sun, Dec 20, 2026: 4 of 4 habits done'`; `mouseleave` on the table → back to today's text; focusing a cell (`cellOn('2026-12-19').focus()`) → that day's text; while the pointer is over another cell, the hovered day's text wins. With `Read` chosen: `'Tue, Dec 22, 2026: Read not done'`.
  - No live region: `fixture.nativeElement.querySelector('[aria-live]')` is `null`.
  - Names as text (Review Focus): with a habit named `'<b>Read</b>'` chosen, the details line's `textContent` contains `'<b>Read</b>'` and the line has no `b` child.
  - Roving tabindex: exactly one cell has `tabindex="0"`, it is `cellOn('2026-12-22')`, all other cells have `'-1'`; after `cellOn('2026-12-15').focus()` the `0` is on that cell.
  - Arrows: from today focused, `ArrowLeft` → `activeDate()` is `'2026-12-15'`, then `ArrowRight` → `'2026-12-22'`; `ArrowUp` from today → `'2026-12-21'`, then `ArrowDown` → `'2026-12-22'`; after a move the details line shows the new day and `tabindex="0"` moved with it.
  - Edges: at today, `ArrowRight` and `ArrowDown` leave `activeDate()` at `'2026-12-22'`; at the first day (`cellOn('2026-09-30').focus()`), `ArrowLeft` and `ArrowUp` leave it at `'2026-09-30'`, and `ArrowRight` → `'2026-10-07'`. None throws, and the returned events have `defaultPrevented === true` (so the page doesn't scroll).
  - Other keys: `press(cell, 'Tab').defaultPrevented` is `false`; `press(cell, 'a').defaultPrevented` is `false`, focus unchanged.
  - Modifiers (Review Focus): `press(cell, 'ArrowLeft', { altKey: true })` (also `ctrlKey`, `metaKey`, `shiftKey`) → `defaultPrevented` is `false` and focus does not move.
- [ ] **Step 2: Run to verify it fails** — `npm test -- --watch=false --include src/app/heatmap/heatmap-page.spec.ts`. Expected: the new tests FAIL (no details line, no `tabindex`).
- [ ] **Step 3: Implement.** In `heatmap-page.ts`: add the two signals, `details`, and `onKeydown`; constants `SHORT_DATE_FORMAT = 'EEE, MMM d, y'` and `ARROW_OFFSETS: Readonly<Record<string, number>> = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 }`. `onKeydown`: return untouched when the key is not in `ARROW_OFFSETS` or any of `altKey`, `ctrlKey`, `metaKey`, `shiftKey` is set; otherwise `event.preventDefault()`, compute `shiftDateKey(focusedDate(), offset)`, return when it is before the first day (`shiftDateKey(today, -(HEATMAP_DAYS - 1))`) or after `store.today()` (plain string comparison), else set `focusedDate` and `.focus()` the cell found by `dataset['date']` among a `viewChildren<ElementRef<HTMLElement>>('dayCell')`. In `heatmap-page.html`: on each day `td` add `#dayCell`, `[attr.tabindex]="cell.date === focusedDate() ? 0 : -1"`, `(focus)="focusedDate.set(cell.date)"`, `(mouseenter)="hoveredDate.set(cell.date)"`; on the `table` add `(mouseleave)="hoveredDate.set(null)"` and `(keydown)="onKeydown($event)"`; after the table add `<p>{{ details() }}</p>` (no `aria-live`). Same lint note as Task 4, Step 4.
- [ ] **Step 4: Run to verify it passes** — same command. Expected: PASS (Task 4's tests too).
- [ ] **Step 5: Commit**

```bash
git add src/app/heatmap/heatmap-page.ts src/app/heatmap/heatmap-page.html src/app/heatmap/heatmap-page.spec.ts
git commit -m "feat(heatmap): add details line and arrow-key navigation"
```

### Task 6 [SampleRepoAIDLC_FE]: Routing, app shell, `app.spec.ts` rework, README

**Files:**

- Create: `src/app/app.routes.ts`
- Modify: `src/app/app.ts`, `src/app/app.config.ts`, `README.md`
- Test: `src/app/app.spec.ts` (rewritten)

**Interfaces:**

- Consumes: `HabitsPage` (`./habits/habits-page`), `HeatmapPage` (`./heatmap/heatmap-page`).
- Produces: `export const routes: Routes` (Global Constraints); `appConfig` gains `provideRouter(routes)`; `App` (selector `app-root`, `OnPush`) renders the nav and `<router-outlet />` and imports `RouterOutlet`, `RouterLink`, `RouterLinkActive` instead of `HabitsPage`.

- [ ] **Step 1: Write the failing tests** — replace `app.spec.ts` (keep the file's imports of `TestBed`, `App`, `HABIT_STORAGE`, `createMemoryStorage`; add `provideRouter`, `Router`, `routes`, `saveHabits`, `HabitStore`, `EMPTY_STREAK`). A helper `createApp(path: string, habits: Habit[] = [])` seeds a memory `Storage` through `saveHabits`, configures `TestBed` with `imports: [App]` and `providers: [provideRouter(routes), { provide: HABIT_STORAGE, useValue: storage }]`, does `const fixture = TestBed.createComponent(App); await TestBed.inject(Router).navigateByUrl(path); await fixture.whenStable();` and returns the fixture. (`App` itself is the fixture so the nav and the outlet are tested together; `RouterTestingHarness` would render only the routed page.) Tests:
  - `/` → `app-habits-page` present, `h1` text contains `Habits`, no `app-heatmap-page`.
  - `/calendar` → `app-heatmap-page` present, `h1` text contains `Calendar`, `document.title` is `'Calendar'`; `/` gives `document.title` `'Habits'`.
  - `/nowhere` → the Habits page, and `TestBed.inject(Router).url` is `'/'`.
  - Nav: `nav[aria-label="Main"]` holds two links with texts `['Habits', 'Calendar']`; at `/` the Habits link has `aria-current="page"` and the Calendar link has no `aria-current`; at `/calendar` the reverse; the active link's class list contains `font-bold` and `underline`.
  - AC6 end to end: one habit `Read`, not done; at `/`, click its checkbox (`input[type="checkbox"]`) and `await fixture.whenStable()`; click the `Calendar` link and `await fixture.whenStable()`; the cell with `data-date` equal to `TestBed.inject(HabitStore).today()` has `data-level` `'3'` (one habit, all done).
- [ ] **Step 2: Run to verify it fails** — `npm test -- --watch=false --include src/app/app.spec.ts`. Expected: FAIL, `./app.routes` not found.
- [ ] **Step 3: Implement.**
  - `app.routes.ts`: `export const routes: Routes` exactly as in Global Constraints.
  - `app.config.ts`: add `provideRouter(routes)` to `providers`.
  - `app.ts`: inline template — `<nav aria-label="Main" class="mx-auto flex max-w-xl gap-4 px-6 pt-6">` with the two links (`routerLink="/"` with `[routerLinkActiveOptions]="{ exact: true }"`, `routerLink="/calendar"`; both `routerLinkActive="font-bold underline"` and `ariaCurrentWhenActive="page"`; link texts `Habits` / `Calendar`), then `<router-outlet />`.
  - `README.md`: after the first paragraph's first sentence add `The Calendar page shows the last 12 weeks as a heatmap, for all your habits together or for one habit you pick.`; at the end of "About your data" add `The Calendar page only reads the check-offs already saved with each habit and stores nothing new.`
- [ ] **Step 4: Run everything** — `npm test -- --watch=false` (all specs, the earlier habits specs unchanged), `npm run lint`, `npm run build`, `npx prettier --check .`. Expected: all pass; the production build stays under the existing budgets.
- [ ] **Step 5: Commit**

```bash
git add src/app/app.routes.ts src/app/app.ts src/app/app.config.ts src/app/app.spec.ts README.md
git commit -m "feat(app): add Habits/Calendar routing and document the Calendar page"
```

## Self-review notes

- **Spec coverage:** AC1–AC3 → Tasks 2 and 4; AC4 → Task 4; AC5 → Task 5; AC6 → Tasks 4 and 6; AC7 → Task 4; AC8 → Tasks 2 (fixed date `'2026-12-22'`) and 3. Routing, nav and unknown-address redirect → Task 6; keyboard → Task 5; `shiftDateKey` → Task 1; README → Task 6.
- **Type consistency:** `HeatLevel`, `HEATMAP_DAYS`, `buildHeatmapRows`, `countDoneOn`, `levelForCount` (Task 2), `describeCount`, `describeHabitDay` (Task 3), `shiftDateKey` (Task 1), `HeatmapCell`, `describeDay`, `selectedHabit`, `focusedDate`, `hoveredDate` are named the same wherever they are used.
- **Choices the design leaves open (no design change):** arrow keys pressed with Alt, Ctrl, Meta or Shift are left to the browser (Task 5); `app.spec.ts` renders `App` itself rather than using `RouterTestingHarness` so the nav and outlet are tested together (Task 6).
