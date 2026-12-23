# Habit calendar heatmap — design

## Summary for product

**What the customer can do**
- Open a new Calendar page from a link at the top of the app, next to a link back to the Habits page.
- See the last 12 weeks at a glance, one square per day, to spot how consistent they've been.
- See all their habits together, or pick one habit to see only that habit's days.
- Point at a day, or move to it with the keyboard, to read its date and how many habits were done.

**What they'll see**
- Two links at the top of every page, "Habits" and "Calendar". The page they're on is marked.
- On the Calendar page: the heading "Calendar", the line "Last 12 weeks", a "Show" choice (All habits, then each habit in list order), the grid of days, a line describing one day, and a small legend.
- The grid has seven rows, Monday at the top down to Sunday, with "Mon", "Wed" and "Fri" written beside their rows. Each column is one week, oldest on the left, this week on the right. The first and last weeks are usually only partly filled; the empty spots are left blank. Today's square has an outline.
- With all habits shown, a day is one of four shades: none, some, most or all of the habits done. The legend reads "None, Some, Most, All".
- With one habit chosen, a day is either the strongest shade (done) or the empty shade (not done). The legend reads "Not done, Done".
- The line under the grid describes the day being pointed at or selected, for example "Tue, Dec 22, 2026: 3 of 4 habits done" or "Tue, Dec 22, 2026: Read done". Before anything is pointed at, it describes today.
- A day ticked on the Habits page shows on the Calendar as soon as they switch to it, with no reload.
- With no habits at all: "Nothing to show yet. Add a habit on the Habits page to see your calendar.", with a link to the Habits page, and no grid.

**Rules and limits**
- The grid always covers exactly 84 days, ending today. "Today" is the date the app was opened on, the same date the Habits page shows.
- "Some" means at least one habit and up to half of them; "most" means more than half but not all; "all" means every habit. With 4 habits: 1 or 2 is some, 3 is most, 4 is all. With 1 habit a day is either none or all.
- The total is the habits that exist now. A habit added recently counts as not done on the days before it was added. Deleted habits don't count at all.
- The keyboard reaches the grid in one Tab press, landing on today. Up and Down move one day, Left and Right move one week, and it stops at the first and last day.
- Screen readers read each day in full, for example "Tuesday, December 22, 2026: 3 of 4 habits done", so the information never depends on colour alone.
- The "Show" choice goes back to All habits when the person leaves the Calendar page.
- Clicking a day does nothing. Typing an address the app doesn't know shows the Habits page.

**Not included**
- Ticking or changing a day from the calendar.
- Any range other than the last 12 weeks, or scrolling back further.
- Month names above the grid.
- Streaks on the calendar (streaks stay on the Habits page).
- Remembering the "Show" choice between visits.

**Decisions that affect the product**
- The calendar is on its own page, reached by links at the top of the app.
- The week starts on Monday.
- "Some" goes up to half of the habits; "most" is more than half.
- The total is the habits that exist now, as the ticket says.
- The keyboard moves through the grid with the arrow keys instead of a Tab press per day.
- The day's details are shown in a line under the grid, because the browser's own hover tooltip doesn't appear for keyboard users.

## Context

TASK-2 built the Angular 22 habit tracker (standalone, zoneless, `OnPush`, signals, Tailwind CSS 4). Everything is under `src/app/habits/`. `HabitStore` (`habit-store.ts`) is the root service holding the habit list in signals, and it is the only code that touches localStorage. `App` (`app.ts`) shows `HabitsPage` directly, and there is no routing, although `@angular/router` is already a dependency. TASK-3 added `completedDates: string[]` to each habit: unique local `YYYY-MM-DD` keys of the days it was ticked. It also added `HabitStore.today` (the local date key fixed when the store is created) and the date helpers in `local-date.ts`. TASK-4 added streaks (saved format version 3) and `previousDateKey`.

This story adds a calendar heatmap of the last 84 days, built from those saved dates. Nothing new needs to be stored. It is a learning project: plain HTML/CSS through Tailwind, no chart library, and the grid logic in small, pure, unit-tested functions (AC8).

The repo has no `CLAUDE.md` or `.claude/` folder of its own, so it has no Project Context beyond its README and earlier designs. Its stack is the org's `frontend/angular` conventions (ANG-xx), as chosen in TASK-2. The repo already exists, so no stack question was asked (`stack: []`).

## Repos

| Order | Repo | What changes |
|---|---|---|
| 1 | SampleRepoAIDLC_FE | Routing with "Habits" / "Calendar" links, a new Calendar page with the heatmap (combined and per-habit, keyboard grid, details line, legend), plain grid and label functions, unit tests, README. Carries this design and the plan. |

## Decisions made during design

| Decision | Choice | Why |
|---|---|---|
| Where the heatmap goes | Its own page at `/calendar`, with "Habits" / "Calendar" links in an app shell | The ticket's open question; human's choice. My recommendation was the same page, under the list. |
| Total for "all habits" | The habits that exist now; deleted habits don't count | The ticket's assumption, kept. Flagged to the human that recently added habits make earlier days look weaker; no objection. |
| Squares and keyboard | A `<table role="grid">` of day cells with a roving tabindex: one Tab stop, arrow keys move (approach B) | Human's choice. Alternatives: a Tab stop per square (A, my recommendation, simplest but up to 84 Tab presses), or SVG rectangles (C, harder focus and styling for no gain). |
| Grid layout | Rows are weekdays, Monday on top; columns are weeks, oldest left; blank spots before the first day and after today | GitHub-style, as the ticket asks. Monday start is my call, accepted. |
| Shade levels | 0 none; 1 = from 1 up to half; 2 = more than half but not all; 3 = all | My call, accepted. It maps the ticket's "no completions, some, most, all" onto counts. |
| One habit | Done = level 3, not done = level 0; legend "Not done / Done" | The ticket: "a day is either done or not done". |
| Tooltip | A details line under the grid for the hovered or focused day, plus a full `aria-label` on each cell; no native `title` tooltip | The browser's tooltip doesn't show on keyboard focus (AC5 asks for hover or focus). My call, accepted. |
| Details line is not a live region | Plain text, not `aria-live` | The focused cell's `aria-label` is already read out, so a live region would read every day twice. ANG-09's "results in an aria-live region" is met by the cell labels, which are what a screen reader user is on. |
| Month labels | None | Keeps the grid simple; the details line and labels give the date. My call, accepted. |
| Today marker | An outline (ring) on today's square | Helps find "now" without relying on colour. My call, accepted. |
| "Show" choice lifetime | Held in the page; resets to All habits when the page is left | Simplest; not saved. My call, accepted. |
| Unknown address | Redirects to the Habits page | My call, accepted. |
| Saved data | Unchanged (no version bump) | The heatmap only reads `completedDates`. |
| Date arithmetic | A new `shiftDateKey(key, days)` in `local-date.ts`, built from local date parts | Same rule as TASK-3 and TASK-4: never `new Date("YYYY-MM-DD")` (UTC) and never 24-hour steps, which break on daylight-saving days. |
| Expiry and sensitivity (WEB-53, WEB-55) | Unchanged: nothing new is stored | No PII, secrets or regulated data. |

## Architecture

The app gains Angular's router. `App` becomes a shell: a `<nav>` with two links and a `<router-outlet />`. Route `''` shows the existing `HabitsPage` unchanged; route `calendar` shows the new `HeatmapPage`. Both pages read the same root `HabitStore`, which lives for as long as the app is open. A tick made on the Habits page is therefore already in `store.habits()` when the Calendar page opens, and `HeatmapPage`'s `computed` signals pick up any change without a reload (AC6).

```
App (nav: Habits | Calendar) ── <router-outlet>
   ├─ ''          → HabitsPage   (unchanged)
   ├─ 'calendar'  → HeatmapPage ──► HabitStore.habits(), HabitStore.today()
   │                     └─► heatmap-grid.ts   (84 days, rows, counts, levels — pure)
   │                     └─► heatmap-labels.ts (label text — pure)
   └─ '**'        → redirect to ''
```

All grid and level logic is plain TypeScript with no Angular (ANG-04), so the AC8 unit tests run it against a fixed date. The component only turns that into cells, handles focus and hover, and formats dates.

## Components

New code goes in a new feature folder `src/app/heatmap/` (stack layout: one folder per feature, tests next to the code).

- **`app.routes.ts`** (new) — the three routes, each page with a `title` (`'Habits'`, `'Calendar'`), so the browser tab shows which page is open.
- **`app.config.ts`** — adds `provideRouter(routes)`.
- **`App`** (`app.ts`) — the shell template: the nav, then `<router-outlet />`. It no longer imports `HabitsPage` directly.
- **`HabitsPage`** — unchanged.
- **`heatmap-grid.ts`** (new, pure) — builds the 84 day keys and the weekday-by-week rows, counts the habits done on a day, and gives a day's level.
- **`heatmap-labels.ts`** (new, pure) — the text after the date: "3 of 4 habits done", "Read done", "Read not done".
- **`HeatmapPage`** (`heatmap-page.ts` / `.html`, new) — the picker, the grid, the details line, the legend and the empty state. It holds the picker choice, the focused day and the hovered day as signals, and handles the arrow keys.
- **`local-date.ts`** — adds `shiftDateKey`.

## Interfaces

None between repos: only `SampleRepoAIDLC_FE` is touched, and the app calls no backend. These are the in-app interfaces the plan and code must follow.

**`local-date.ts`** adds:
- `shiftDateKey(key: string, days: number): string` — the local date key `days` days after `key` (negative for before). It splits the key with `localDateKeyToDate`, then returns `toLocalDateKey(new Date(year, month, day + days))`. `previousDateKey` stays as it is.

**`src/app/heatmap/heatmap-grid.ts`** (no Angular, no side effects):
- `HEATMAP_DAYS = 84`
- `type HeatLevel = 0 | 1 | 2 | 3`
- `buildHeatmapDays(today: string): string[]` — the 84 keys from `shiftDateKey(today, -83)` to `today`, oldest first.
- `weekdayIndex(key: string): number` — `0` = Monday … `6` = Sunday, from `localDateKeyToDate(key).getDay()` as `(getDay() + 6) % 7`.
- `buildHeatmapRows(today: string): (string | null)[][]` — 7 rows (Monday first). Each row has one entry per week column, and the columns run from the week (Monday to Sunday) holding the first day to the week holding `today`. That is 13 columns, or 12 when the first day is a Monday (when today is a Sunday). An entry is the day's key, or `null` before the first day or after `today`. Every one of the 84 days appears exactly once.
- `countDoneOn(date: string, habits: readonly Habit[]): number` — how many of `habits` have `date` in `completedDates`.
- `levelForCount(done: number, total: number): HeatLevel`:
  - `0` when `done <= 0` or `total <= 0`;
  - `3` when `done >= total`;
  - `2` when `done * 2 > total`;
  - `1` otherwise.

**`src/app/heatmap/heatmap-labels.ts`** (no Angular):
- `describeCount(done: number, total: number): string` — `"<done> of <total> habits done"`, with `"habit"` when `total` is 1 (e.g. `"1 of 1 habit done"`, `"0 of 4 habits done"`).
- `describeHabitDay(name: string, isDone: boolean): string` — `"<name> done"` or `"<name> not done"`.

**`app.routes.ts`**:
- `routes: Routes = [{ path: '', component: HabitsPage, title: 'Habits' }, { path: 'calendar', component: HeatmapPage, title: 'Calendar' }, { path: '**', redirectTo: '' }]`.

**`App`** template:
- `<nav aria-label="Main">` holding `<a routerLink="/" routerLinkActive="…" [routerLinkActiveOptions]="{ exact: true }" ariaCurrentWhenActive="page">Habits</a>` and `<a routerLink="/calendar" routerLinkActive="…" ariaCurrentWhenActive="page">Calendar</a>`. The active link is also bold and underlined, so it isn't marked by colour alone.
- Then `<router-outlet />`. Imports `RouterOutlet`, `RouterLink`, `RouterLinkActive`. `OnPush`.
- The nav uses the same width and padding as the pages (`mx-auto max-w-xl px-6`).

**`HeatmapPage`** (`selector: 'app-heatmap-page'`, `OnPush`, reads `HabitStore` with `inject()`):
- **State (signals):**
  - `selectedHabitId: string`, `''` = all habits;
  - `focusedDate: string`, starts as `store.today()`;
  - `hoveredDate: string | null`.
- **`selectedHabit`** (`computed`) — the habit with `selectedHabitId`, or `null`. A missing id counts as all habits.
- **`rows`** (`computed`) — `buildHeatmapRows(store.today())` turned into cells. Each cell is `null` or `{ date, level, label, isToday }`:
  - all habits: `level = levelForCount(countDoneOn(date, habits), habits.length)`;
  - one habit: `level` is `3` when its `completedDates` has `date`, else `0`;
  - `label` = `formatDate(<date>, 'EEEE, MMMM d, y', 'en-US')` + `': '` + `describeCount(…)` or `describeHabitDay(…)`. Dates are turned into a `Date` only with `localDateKeyToDate`, never `new Date(string)`.
- **`details`** (`computed`) — the same text for `hoveredDate() ?? focusedDate()`, with the short date format `'EEE, MMM d, y'` (e.g. `"Tue, Dec 22, 2026: 3 of 4 habits done"`).
- **Template, when `store.habits()` is empty:** `<h1>Calendar</h1>` and `<p>Nothing to show yet. Add a habit on the <a routerLink="/">Habits page</a> to see your calendar.</p>`. No picker, grid, details line or legend.
- **Template otherwise**, inside `<main class="mx-auto flex max-w-xl flex-col gap-4 p-6">`:
  - `<h1>Calendar</h1>` and `<p>Last 12 weeks</p>`.
  - `<label for="heatmap-habit">Show</label>` with `<select id="heatmap-habit">`: an option `''` "All habits", then one option per habit (value = id, text = name by interpolation, ANG-10). On change it sets `selectedHabitId`.
  - `<table role="grid" aria-label="Habit calendar, last 12 weeks">`, one `<tr>` per weekday row. Each row starts with a `<th scope="row" aria-hidden="true">` holding "Mon", "Wed" or "Fri" on those rows and nothing on the others. Then one `<td>` per column:
    - `null` → an empty `<td>` with no role;
    - a day → `<td role="gridcell" #dayCell [attr.data-date]="date" [attr.data-level]="level" [attr.aria-label]="label" [attr.tabindex]="date === focusedDate() ? 0 : -1">`, a fixed-size square with the shade class, plus `ring-2 ring-gray-900` when `isToday` and a visible focus outline (`focus:outline-2 focus:outline-offset-2 focus:outline-blue-700`);
    - `(focus)` sets `focusedDate` to that date;
    - `(mouseenter)` sets `hoveredDate`;
    - the table's `(mouseleave)` sets `hoveredDate` to `null`.
  - `<p>{{ details() }}</p>` under the grid. Not `aria-live` (see Decisions).
  - A legend `<ul>`: a swatch (`aria-hidden="true"`) and a text label for each shade. "None", "Some", "Most", "All" with all habits; "Not done", "Done" (levels 0 and 3) with one habit.
- **Shade classes**, one constant map from level to Tailwind class: `0: 'bg-gray-200'`, `1: 'bg-green-200'`, `2: 'bg-green-400'`, `3: 'bg-green-700'`.
- **Keys** — `(keydown)` on the table:
  - `ArrowUp` −1 day, `ArrowDown` +1, `ArrowLeft` −7, `ArrowRight` +7, through `shiftDateKey(focusedDate(), offset)`;
  - the new date is used only if it is between the first day and `today` (string comparison works for `YYYY-MM-DD`). Then `focusedDate` is set and that cell is focused, found by `data-date` among `viewChildren('dayCell')`;
  - an arrow key that would leave the range does nothing;
  - arrow keys call `preventDefault()` so the page doesn't scroll;
  - all other keys, Tab included, are left alone.
- Today is `store.today()`, never `new Date()`, so the grid and the Habits page always agree.

**`HabitStore`, `Habit`, `habit-storage.ts`, saved format**: unchanged.

## Data flow

1. The app opens. `HabitStore` loads the habits and fixes `today` (unchanged behaviour).
2. The person clicks "Calendar". The router shows `HeatmapPage`, and `rows` is computed from `store.habits()`, `store.today()` and `selectedHabitId()`.
3. Choosing a habit in "Show" sets `selectedHabitId`; `rows`, `details` and the legend recompute.
4. Hovering or focusing a cell sets `hoveredDate` / `focusedDate`; `details` recomputes. The arrow keys move `focusedDate` and the focus.
5. A habit ticked or unticked on the Habits page changes `store.habits()`. The next time the Calendar is shown, or at once if `setDoneToday` runs while it is shown, `rows` recomputes and today's square changes, with no reload (AC6).

## Error handling

- No new failure paths: the page only reads data already loaded and checked by `loadHabits`. Unreadable saved data still means no habits, which shows the empty state here.
- A failed save is reported on the Habits page as today; the Calendar shows what is in the store.
- A selected habit id that is no longer in the list counts as all habits (defensive; deleting happens on the other page, and the choice resets when the page is left).
- An arrow key past the first or last day does nothing; it never throws.

## Testing

All through `ng test` (Vitest with jsdom), with the in-memory `Storage` from `src/app/habits/testing/memory-storage.ts` through `HABIT_STORAGE`, and `vi.useFakeTimers()` / `vi.setSystemTime()` with dates built in local time (e.g. `new Date(2026, 11, 22, 9, 0)`, a Tuesday), so results are the same in every timezone. No test touches the real `localStorage` or depends on another test.

- **`local-date.spec.ts`** — `shiftDateKey`:
  - `('2026-12-22', -83)` → `'2026-09-30'`;
  - `('2026-12-31', 1)` → `'2027-01-01'`;
  - `('2028-03-01', -1)` → `'2028-02-29'`;
  - `('2026-12-22', 0)` unchanged;
  - a step across a daylight-saving change day.
- **`heatmap-grid.spec.ts`** (AC8, fixed date `'2026-12-22'`):
  - `buildHeatmapDays`: 84 keys, unique, ascending, first `'2026-09-30'`, last `'2026-12-22'`;
  - `weekdayIndex`: Monday → 0, Sunday → 6;
  - `buildHeatmapRows`:
    - 7 rows of 13 columns;
    - the first column holds `null` for Monday and Tuesday, then Wednesday `'2026-09-30'` to Sunday;
    - the last column holds Monday `'2026-12-21'` and Tuesday `'2026-12-22'`, then `null`;
    - the non-null entries are exactly the 84 days (AC1);
    - with today `'2026-12-27'` (a Sunday): 12 full columns, no `null`;
    - a range crossing a daylight-saving change and a year end keeps 84 days and correct weekdays;
  - `countDoneOn`: counts only habits whose `completedDates` has the date;
  - `levelForCount`:
    - `(0,4)` → 0, `(1,4)` → 1, `(2,4)` → 1, `(3,4)` → 2, `(4,4)` → 3 (AC2, AC3);
    - `(1,1)` → 3, `(0,1)` → 0;
    - `(1,2)` → 1, `(2,3)` → 2;
    - `(0,0)` → 0.
- **`heatmap-labels.spec.ts`**:
  - `describeCount(3, 4)` → `"3 of 4 habits done"`;
  - `describeCount(1, 1)` → `"1 of 1 habit done"`;
  - `describeCount(0, 4)` → `"0 of 4 habits done"`;
  - `describeHabitDay('Read', true/false)`.
- **`heatmap-page.spec.ts`**:
  - AC1: 84 gridcells, and the last one in date order is today with the outline;
  - AC2: 4 habits all done on a day → that cell's `data-level` is 3;
  - AC3: none done → 0, and a partial count gives 1 or 2;
  - AC4: choosing "Read" in Show → only Read's days have level 3, all others 0, and the legend reads "Not done / Done";
  - AC5: each cell's `aria-label` has the full date and "N of M habits done". Hovering a cell, and focusing one, shows its short text in the details line, which starts on today;
  - AC6: `store.setDoneToday(id, true)` while the page is shown → today's cell level changes after `whenStable()`, with no new page or store;
  - AC7: no habits → the empty message and a link to `/`, and no grid;
  - keyboard:
    - exactly one cell has `tabindex="0"` (today);
    - ArrowLeft moves focus a week back, ArrowUp a day back;
    - at today, ArrowRight and ArrowDown do nothing;
    - at the first day, ArrowLeft and ArrowUp do nothing;
  - habit names in the picker render as text (ANG-10).
- **`app.spec.ts`** (with `provideRouter(routes)` and `RouterTestingHarness`):
  - `/` shows the Habits page, `/calendar` the Calendar page, and an unknown path the Habits page;
  - both links are shown, and the current one has `aria-current="page"`;
  - a habit ticked on the Habits page shows on the Calendar after following the link (AC6 end to end).
- **Existing specs** (`habits-page.spec.ts` and the rest) still pass unchanged.
- **Checks before a PR** (ANG-11, ANG-12): `npm test`, `npm run lint`, `npm run build` and `npx prettier --check .` all pass.
- **README:** the intro mentions the Calendar page (last 12 weeks, all habits or one), and "About your data" says the calendar only reads the saved check-offs and stores nothing new.

## Out of scope

- Editing completions by clicking a day (the ticket's out of scope).
- Ranges other than the last 12 weeks, or scrolling back.
- Charting libraries.
- Streaks on the calendar (TASK-4 shows them on the Habits page).
- Month labels, and remembering the "Show" choice.
- Counting only the habits that existed on each day (the ticket's assumption uses today's habits).
- Updating "today" at midnight while the app stays open (unchanged from TASK-3).
- Any backend, accounts or syncing between devices.
