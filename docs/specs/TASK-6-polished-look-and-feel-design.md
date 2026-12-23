# Polished look and feel — design

## Summary for product

**What the customer can do**
- Open the app and move between the Habits and Calendar pages from a header that always shows which page they're on.
- Tick a habit for today with one large, easy-to-hit box, and see straight away how many of today's habits are done.
- See each habit's current streak as a badge, with its longest streak underneath.
- Delete a habit only after confirming it, so a mis-click never loses one.
- See the last 12 weeks on the Calendar with month names and a short summary of how it went.
- Switch the app between light and dark with a button in the header. The app remembers the choice on this device.
- Use the app in dark mode, on a phone from 360px wide, and with only the keyboard.

**What they'll see**
- A bright, playful look: a pale violet background, white rounded cards, a violet accent colour, and orange flame badges for streaks. In dark mode the same layout on near-black, with softer colours.
- A header with a small check-mark logo and the name "Habit Tracker", two pill-shaped links, "Habits" and "Calendar", and a round light/dark button. The page they're on is a filled, bold pill.
- The light/dark button shows a sun in light mode. In dark mode it shows a moon and is filled in. On a phone, the name has the first line, and the two links and the button share the line below it.
- On the Habits page:
  - A "Today" card reading, for example, "2 of 3 done" with a progress bar. When every habit is done it says "All done for today!" with a sparkle and a little bounce.
  - The add-a-habit form in its own card.
  - One card per habit. Ticking the box fills it with a check mark and gives it a short pop. The card turns violet-tinted, a "Done" label appears, and the name is struck through, so "done" never depends on colour alone.
  - A flame badge such as "3 days" (a grey flame at 0), and "Longest: 5 days" in small text.
  - A small bin button on each card. Pressing it asks "Delete "Read"? Yes / No" inside the card, as today.
- On the Calendar page, everything sits in one card. The grid is centred, has Mon/Wed/Fri beside it and short month names above it, and uses violet shades. Under the details line and the legend there is a summary: "Days with a habit done: 23 of 84" and "Best day: Tue, Dec 8 (4 of 4)". With one habit picked, it says "Days done: 12 of 84".
- With no habits yet, both pages show a friendly card with an icon:
  - Habits page: "No habits yet", with an arrow pointing to the add form.
  - Calendar page: "Nothing to show yet", with a link and a "Go to Habits" button.

**Rules and limits**
- The first time, the app follows the device's light or dark setting. Once someone presses the light/dark button, the app keeps their choice on this device, even if the device setting changes, until they press it again.
- The choice is kept on this device only, separately from the habits. It is forgotten after 365 days without opening the app, and clearing the browser's data removes it. If the browser can't save it, the button still works for this visit.
- When the app opens with a choice that differs from the device setting, the device's theme may show for a split second before the chosen one.
- Animations (the tick pop, the all-done bounce) don't play when the device asks for reduced motion.
- Every button and link can be reached and used with the keyboard and shows a clear violet focus outline.
- Text is readable (WCAG AA contrast) in both light and dark mode.
- On a 360px-wide screen nothing scrolls sideways, and the calendar squares get slightly smaller to fit.
- "Best day" is the day with the most habits done; if several days tie, the most recent one is shown. If nothing was done in the 12 weeks, the summary says "No habits done in the last 12 weeks yet." instead.
- Nothing about how habits, ticks or streaks are saved or counted changes. Existing saved data keeps working.

**Not included**
- New features or data: reminders, goals, categories, accounts, sync.
- A "follow my device" choice once a theme has been picked. The button only switches between light and dark.
- Keeping the theme choice in step across devices or browsers.
- An "undo" message after deleting (the confirm step is kept instead).
- Web fonts or any new UI library.

**Decisions that affect the product**
- The look is bright and playful, with violet as the main colour and orange for streaks.
- Deleting keeps the confirm step instead of an undo message.
- The app's name in the header is "Habit Tracker", because "Habits" is already the name of the first link.
- Finishing every habit for the day shows a small celebration.
- There is a light/dark button in the header. The ticket left a manual switch out, but it was asked for in the design review. It has two choices, light and dark, and the choice is remembered on this device.
- The calendar summary shows days with any habit done and the best day, or days done when one habit is picked.

## Context

The repo is the Angular 22 habit tracker built by TASK-2 to TASK-5: standalone, zoneless, `OnPush` components and signals, with Tailwind CSS 4 (`src/styles.css` holds only `@import 'tailwindcss';`).
- **`App`** (`app.ts`) is a shell with a `<nav aria-label="Main">` (active link `font-bold underline`) and a `<router-outlet />`.
- **`HabitsPage`** shows today's date, the `AddHabitForm`, a save-failed alert, and a `<ul>` of `HabitRow`s. Each row has a native checkbox, the name (struck through and grey when done), the text "Current streak: N days · Longest: N days" and an inline Delete → "Delete "X"? Yes / No" confirm.
- **`HeatmapPage`** (TASK-5) shows a picker, a `role="grid"` table of 84 days with a roving tabindex, a details line and a legend, built from the pure functions in `heatmap-grid.ts` and `heatmap-labels.ts`.
- **Colours** are stock Tailwind greys, blue and greens, there is no dark mode, and nothing is shared between templates.

This story is a restyle with no new habit data. It touches every template and adds a shared palette, a few shared presentational pieces, two small pure calculations (today's progress, the heatmap summary) and one new grid helper (month labels). It also adds a light/dark button that remembers its choice. The ticket lists "a manual light/dark switch" as out of scope. In the design review, the reviewer asked for dark mode to be revisited, and the requester then asked for a manual switch in the header (`/spec --revise`). So this design adds it, on purpose. The ticket file is unchanged. It is a learning project, so the code stays simple and readable. The constraints are Tailwind only with no UI library, WCAG AA in both themes, keyboard-only use, reduced motion respected, the saved format unchanged, and lint, tests and build passing.

**Project Context.** The repo has no `CLAUDE.md` or `.claude/` folder of its own, so its Project Context is the README and the earlier designs. It follows the org's `frontend/angular` conventions (ANG-xx), as chosen in TASK-2. The repo already exists, so no stack question was asked (`stack: []`). ANG-14 ("utility classes in templates; a repeated pattern becomes a component, not custom CSS; no second styling approach") shapes the theme approach below.

## Repos

| Order | Repo | What changes |
|---|---|---|
| 1 | SampleRepoAIDLC_FE | A shared palette with light and dark values in `styles.css`, shared `Card`/`Icon`/`ProgressBar` components, a remembered light/dark switch (`src/app/theme/`), a restyled shell, Habits page (progress card, habit cards, streak badge, delete button, empty state) and Calendar page (card, month labels, summary, empty state), new pure functions and tests, and README. Carries this design and the plan. |

## Decisions made during design

| Decision | Choice | Why |
|---|---|---|
| Visual direction | Bright and playful: violet accent, orange streaks, rounded-2xl cards, pill buttons, a tick pop and an all-done bounce | The ticket's open question; the human's choice. My recommendation was calm and minimal. |
| Delete protection | Keep the existing inline confirm ("Delete "X"? Yes / No"), restyled; Delete becomes a quiet bin icon button | The ticket's open question; the human chose my recommendation. It already works with the keyboard and screen readers and needs no new logic. |
| Theme approach | **A: named colours.** One `@theme` palette in `src/styles.css` (e.g. `bg-card`, `text-accent`, `bg-heat-2`). Each colour lists its light and dark value together with CSS `light-dark()`. The page's `color-scheme` picks one: the device setting by default, or the switch's choice through a `data-theme` attribute on `<html>`. Templates never use `dark:` | Approach A was the human's choice of my recommendation. Alternative B (stock colours with `dark:` pairs in every template) repeats each pair across about 8 templates and makes dark mode easy to miss. A custom CSS class file was ruled out by ANG-14. `light-dark()` replaced the earlier single `prefers-color-scheme` block when the switch was added: the switch needs a way to override the device, and this keeps every value in one place instead of writing the dark values twice. My call. |
| Manual theme switch | One round button in the header with two choices, light and dark. It starts on the device's setting and pressing it flips it. It is a `<button>` with `aria-label="Dark mode"` and `aria-pressed`, and the icon (sun or moon) and the fill show the state, not colour alone | The requester asked for it in the design review (`--revise`), which reverses the ticket's "system setting only" line. Two choices instead of three (device/light/dark) was the human's choice of my recommendation: it is simpler and fits a 360px header. |
| Remembering the choice | Saved in browser storage under its own key, `habit-tracker-theme`, as `{ theme, savedAt }`. It is forgotten after 365 days without use (the habits' `EXPIRY_DAYS`), like the habits. It uses the same `HABIT_STORAGE` token, so tests use the in-memory storage | The human's choice of my recommendation. WEB-53 allows non-sensitive UI state in client storage, and WEB-55 asks for an expiry. The habits' saved format is untouched. |
| Applying a saved choice | Done by `ThemeStore` when the app starts. No script in `index.html`, so a choice that differs from the device may show the device's theme for a split second while the app loads | WEB-38 allows no inline scripts. A separate early script file would split the storage logic outside the tested code. My call, and the flash was named in the question the human answered. |
| Header on a phone | Below `sm`: the name on row 1, the nav and the switch on row 2 (switch at the right). From `sm`: name, nav, switch in one row. The visual order always matches the DOM and Tab order | Name, two pills and a 44px button don't fit in 328px on one row (AC8), but the pills and the button do (about 245px). My call. |
| Repeated pieces | Small presentational components in `src/app/shared/`: `Card`, `Icon`, `ProgressBar` | ANG-14: a repeated pattern becomes a component. |
| App name | "Habit Tracker" in the header (README and package name) | The ticket allowed a better name than "Habits", which already labels the first nav link. My call, accepted. |
| Active nav marker | Filled accent pill, plus bold, plus `aria-current="page"`; the underline is dropped | Not colour alone (weight and shape change too). My call, accepted. |
| Done state | Checked box with a check mark, a "Done" chip with a check icon, the name struck through and muted, and an accent-soft card | AC3: not by colour alone. My call, accepted. |
| Tick control | The native `<input type="checkbox">` stays, styled (`appearance-none`, 44px) with a check-mark overlay | Keeps keyboard and screen-reader behaviour and the existing tests that click the checkbox. My call, accepted. |
| Tick animation | A short "pop" only when ticked in this visit (not on page load), `motion-safe:` only | Reduced motion respected; no animation storm when the page opens. My call, accepted. |
| All-done celebration | "All done for today!" with a sparkle icon and a one-time bounce, `motion-safe:` only | Part of the bright-and-playful option the human chose. |
| Today's progress | "N of M done" in a polite live region, plus a `role="progressbar"` bar | AC3 and ANG-09 (results in an `aria-live` region). My call, accepted. |
| Month labels | The short month name above the column holding that month's 1st; the first column takes its own month; a first label spanning under 2 columns is left blank | Labels never overlap. My call, accepted. Reverses TASK-5's "no month labels", as the ticket asks. |
| Heatmap summary | All habits: days with any habit done (of 84), and the best day (most done, latest on a tie). One habit: days done (of 84). None done: a "none yet" line | The ticket's example summary. My call, accepted. |
| Phone fit | Page padding `px-4`, card padding `p-4`, day squares 14px below `sm` (16px from `sm`) | 13 week columns must fit in 360px with no sideways scroll (AC8). My call, accepted. |
| Focus outline | One global `:focus-visible` outline in the accent colour, in Tailwind's base layer; the grid cells keep their own `focus:` outline (now accent) | No control can miss it (AC9). The cells keep theirs because they are focused from script by the arrow keys. My call, accepted. |
| Fonts and icons | System font stack, no web font; icons are hand-written inline SVG paths in one `Icon` component, always `aria-hidden` (now including `sun` and `moon` for the switch) | No download, no external request, no third-party asset licence. The ticket allows inline SVG. My call. |
| Style-class tests | Tests that assert exact old classes or wording (nav `underline`, `text-gray-500`, the "Current streak: … · Longest: …" sentence, the empty-state sentences) are updated to the new markup. Behaviour tests stay unchanged | A restyle changes classes; behaviour must not change. My call, accepted. |
| Saved data | The habits' saved format is unchanged. The only new stored value is the theme choice, under its own key | Out of scope by the ticket. A separate key keeps the habit data and its upgrade logic untouched. |

## Architecture

Nothing structural changes: same routes, same `HabitStore`, same pages. A themed palette, a small theme feature and shared pieces are added under the existing pages:

```
src/styles.css ── @theme palette (each colour: light-dark(light, dark))
                  + keyframes (pop, bounce-once)
                  + base layer (color-scheme from [data-theme] or the device, body colours, :focus-visible)
        │  (utility classes: bg-page, bg-card, text-ink, text-muted, text-accent, bg-heat-0..3, …)
        │                         ▲ data-theme="light" | "dark" on <html> (set only once chosen)
        │  src/app/theme/  ThemeStore ──► theme-preference.ts (pure: load / save / next)
        │                  ThemeToggle (header button, reads ThemeStore)
        ▼
src/app/shared/  Card · Icon · ProgressBar          (presentational, no state, no store)
        ▼
App shell (header + nav + ThemeToggle) ── <router-outlet>
   ├─ HabitsPage ── TodayProgressCard ──► today-progress.ts (pure)
   │             ── AddHabitForm (restyled)
   │             ── HabitRow (restyled card, badge, bin button, existing confirm)
   └─ HeatmapPage ──► heatmap-grid.ts   (+ buildMonthLabels, pure)
                  ──► heatmap-summary.ts (pure)  ──► heatmap-labels.ts (+ summary text, pure)
```

Every calculation the ticket asks to test lives in plain TypeScript with no Angular (ANG-04). Components only show it.

## Components

- **`src/styles.css`**:
  - `@import 'tailwindcss';`
  - one `@theme` block with the palette tokens, each written as `light-dark(<light>, <dark>)`, and the two animations (see Interfaces);
  - `@layer base` with `color-scheme: light dark` on `:root`, `color-scheme: light` on `:root[data-theme='light']`, `color-scheme: dark` on `:root[data-theme='dark']`, the page background and text colour on `body`, and a global `:focus-visible` outline.

  No other custom CSS.
- **`src/index.html`** — `<title>` stays; `<body>` gets no classes (the base layer handles it). No script is added.
- **`src/app/shared/card.ts`** (new) — `Card`, selector `app-card`, `OnPush`. Content projection only. Its host gets the card classes: `block rounded-2xl bg-card p-4 shadow-sm sm:p-5`.
- **`src/app/shared/icon.ts`** (new) — `Icon`, selector `app-icon`, `OnPush`. Takes `name` and renders one inline `<svg>` with `aria-hidden="true"`, `focusable="false"`, `fill`/`stroke="currentColor"`, sized by the host's classes. Paths are hand-written; no copied icon set.
- **`src/app/shared/progress-bar.ts`** (new) — `ProgressBar`, selector `app-progress-bar`, `OnPush`. A track (`bg-accent-soft`) and a fill (`bg-accent`, width as a percentage) inside one element with `role="progressbar"` and `aria-valuemin`, `aria-valuemax`, `aria-valuenow` and `aria-valuetext`.
- **`src/app/theme/theme-preference.ts`** (new, pure, no Angular) — the theme type, its storage key, and loading, saving and flipping the choice.
- **`src/app/theme/theme-store.ts`** (new) — `ThemeStore`, `providedIn: 'root'`:
  - reads the saved choice once and watches the device setting;
  - exposes the theme in use;
  - `toggle()` flips the theme, saves it, and sets `data-theme` on `<html>`.
- **`src/app/theme/theme-toggle.ts`** (new) — `ThemeToggle`, selector `app-theme-toggle`, `OnPush`. The header's light/dark button.
- **`App`** (`app.ts`) — a `<header>` holding:
  - the logo icon plus "Habit Tracker" (as plain text, not a heading, so each page's `h1` stays its only `h1`);
  - the `<nav aria-label="Main">` with the two pill links. Same `routerLink`, `routerLinkActiveOptions` and `ariaCurrentWhenActive` as today;
  - `<app-theme-toggle />`.

  Creating the header creates `ThemeStore`, which applies a saved choice as the app starts.
- **`src/app/habits/today-progress.ts`** (new, pure) — counting and wording for today's progress.
- **`src/app/habits/today-progress-card.ts`** (new) — `TodayProgressCard`, selector `app-today-progress-card`, `OnPush`. Reads `HabitStore` with `inject()`. Shows the title "Today", the live count line, the `ProgressBar`, and the all-done line.
- **`HabitsPage`** (`habits-page.html/.ts`):
  - the `h1` "Habits" and the "Today: <full date>" line;
  - then `TodayProgressCard` (only when there are habits);
  - the `AddHabitForm` inside a `Card`, then the save-failed alert;
  - then the list (`<ul class="flex flex-col gap-3">`, one `<li>` per `HabitRow`), or the empty-state `Card`.
  - Delete handling and refocusing the form are unchanged.
- **`HabitRow`** (`habit-row.html/.ts`) — restyled as a card:
  - the styled checkbox;
  - the name and the "Done" chip;
  - the streak badge and the "Longest" line;
  - the bin button, or the existing confirm.

  It gains a `justTicked` signal for the pop animation. Its inputs, outputs, focus handling and aria-labels are unchanged.
- **`AddHabitForm`** — classes only: accent Add button with a plus icon, a themed input, and the error in `text-danger`. Behaviour unchanged.
- **`src/app/heatmap/heatmap-grid.ts`** — adds `buildMonthLabels`.
- **`src/app/heatmap/heatmap-summary.ts`** (new, pure) — `summarizeHeatmap`.
- **`src/app/heatmap/heatmap-labels.ts`** — adds the summary sentences.
- **`HeatmapPage`** (`heatmap-page.html/.ts`):
  - the `h1` stays outside the card;
  - inside a `Card`: the "Last 12 weeks" line and the picker in one row (wrapping on a phone);
  - the table, centred, with a new `<thead>` row of month labels;
  - then the details line, the legend, and the summary.
  - `SHADE_CLASSES` and `TODAY_RING_CLASSES` switch to theme tokens; the empty state becomes a `Card`.
- **`README.md`**:
  - a short "Look and feel" note: the app follows the device's light or dark setting until the header's light/dark button is pressed, and then keeps that choice on this device; animations respect reduced motion; the layout works from 360px wide;
  - one sentence in "About your data": the theme choice is saved in localStorage separately from the habits, and is cleared after 365 days without use.

## Interfaces

None between repos: only `SampleRepoAIDLC_FE` is touched and the app calls no backend. These are the in-app interfaces the plan and code must follow.

**Theme tokens (`src/styles.css` `@theme`)** — Tailwind 4 turns `--color-<name>` into `bg-<name>`, `text-<name>`, `border-<name>`, `ring-<name>` and so on. Each token is written once as `--color-<name>: light-dark(<light>, <dark>);`, e.g. `--color-page: light-dark(#f5f3ff, #020617);`. Values (light / dark):

| Token | Light | Dark | Used for |
|---|---|---|---|
| `page` | `#f5f3ff` (violet-50) | `#020617` (slate-950) | page background |
| `card` | `#ffffff` | `#0f172a` (slate-900) | cards, inputs |
| `ink` | `#0f172a` (slate-900) | `#f8fafc` (slate-50) | main text, today ring |
| `muted` | `#475569` (slate-600) | `#cbd5e1` (slate-300) | secondary text, quiet buttons |
| `line` | `#ddd6fe` (violet-200) | `#334155` (slate-700) | borders |
| `accent` | `#7c3aed` (violet-600) | `#a78bfa` (violet-400) | ticks, active pill, buttons, progress fill, focus outline, accent text |
| `on-accent` | `#ffffff` | `#0f172a` | text and icons on `accent` |
| `accent-soft` | `#ede9fe` (violet-100) | `#2e1065` (violet-950) | done card tint, progress track, chips |
| `streak` | `#ea580c` (orange-600) | `#fb923c` (orange-400) | flame icon |
| `streak-ink` | `#9a3412` (orange-800) | `#fed7aa` (orange-200) | badge text |
| `streak-soft` | `#ffedd5` (orange-100) | `#431407` (orange-950) | badge background |
| `danger` | `#b91c1c` (red-700) | `#fca5a5` (red-300) | errors, the "Yes" button |
| `on-danger` | `#ffffff` | `#0f172a` | text on `danger` |
| `danger-soft` | `#fef2f2` (red-50) | `#450a0a` (red-950) | save-failed alert background |
| `heat-0` | `#e2e8f0` (slate-200) | `#1e293b` (slate-800) | calendar: none / not done |
| `heat-1` | `#ddd6fe` (violet-200) | `#4c1d95` (violet-900) | calendar: some |
| `heat-2` | `#a78bfa` (violet-400) | `#7c3aed` (violet-600) | calendar: most |
| `heat-3` | `#6d28d9` (violet-700) | `#c4b5fd` (violet-300) | calendar: all / done |

**Text pairs that must meet WCAG AA (4.5:1) in both themes**, to be checked with a contrast checker before the PR:
- `ink`, `muted` and `accent` on `card` and on `page`;
- `accent` on `accent-soft`;
- `on-accent` on `accent`;
- `streak-ink` on `streak-soft`;
- `danger` on `card` and on `danger-soft`;
- `on-danger` on `danger`.

Icons and the focus outline need 3:1 against what they sit on. A value may be nudged one Tailwind step if a pair fails; record that in the PR.

**Which value applies (`@layer base`)**:
```css
:root { color-scheme: light dark; }               /* no choice: follow the device */
:root[data-theme='light'] { color-scheme: light; }
:root[data-theme='dark'] { color-scheme: dark; }
```
`light-dark()` picks the light or dark value from the element's `color-scheme`. Native controls and scrollbars follow it too.

**Animations (`@theme`)**:
- `--animate-pop: pop 200ms ease-out` — keyframes scale 1 → 1.15 → 1.
- `--animate-bounce-once: bounce-once 600ms ease-out 1` — a single small upward bounce.
- Both are only ever used as `motion-safe:animate-pop` / `motion-safe:animate-bounce-once`.

**`src/app/shared/icon.ts`**:
- `type IconName = 'logo' | 'check' | 'plus' | 'trash' | 'flame' | 'sparkles' | 'sprout' | 'calendar' | 'arrow-up' | 'sun' | 'moon'`.
- `readonly name = input.required<IconName>()`. The template is an `@switch` over `name()`, one `<svg viewBox="0 0 24 24">` per case.

**`src/app/shared/progress-bar.ts`**:
- `readonly value = input.required<number>()`, `readonly max = input.required<number>()` and `readonly label = input.required<string>()` (the `aria-valuetext`).
- The fill width is `max() > 0 ? (value() / max()) * 100 : 0` percent, clamped to 0–100.

**`src/app/theme/theme-preference.ts`** (no Angular):
- `type Theme = 'light' | 'dark'`.
- `THEME_STORAGE_KEY = 'habit-tracker-theme'`. The stored value is JSON: `{ "theme": "light" | "dark", "savedAt": "<ISO timestamp>" }`.
- `loadTheme(storage: Storage, now: Date): Theme | null`. Never throws. Returns `null` in these cases:
  - nothing is saved;
  - reading fails;
  - the value isn't valid JSON of that shape;
  - `savedAt` is more than `EXPIRY_DAYS` (365, imported from `habit-storage.ts`) before `now`. Then it also removes the key, ignoring a failure.
- `saveTheme(storage: Storage, theme: Theme, now: Date): boolean` — writes `{ theme, savedAt: now.toISOString() }`; `false` if the write fails, never throws.
- `nextTheme(theme: Theme): Theme` — `'light'` ↔ `'dark'`.

**`ThemeStore`** (`src/app/theme/theme-store.ts`, `@Injectable({ providedIn: 'root' })`):
- Injects `HABIT_STORAGE` (the browser `Storage`, replaced by the in-memory one in tests) and `DOCUMENT`.
- `private readonly chosen = signal<Theme | null>(loadTheme(storage, new Date()))`.
- **Device setting:** `private readonly deviceDark = signal(<matches>)` from `window.matchMedia('(prefers-color-scheme: dark)')`, kept up to date with a `change` listener. When `matchMedia` doesn't exist (e.g. jsdom), it is `false` and no listener is added.
- `readonly theme: Signal<Theme> = computed(() => chosen() ?? (deviceDark() ? 'dark' : 'light'))`.
- **Constructor:** when a choice was loaded, it sets `data-theme` on `document.documentElement` and saves it again, which restarts the 365-day count, as the habits do. With no choice it sets no attribute, so the CSS follows the device.
- **`toggle()`:**
  - `const next = nextTheme(theme())`;
  - `chosen.set(next)`;
  - `document.documentElement.setAttribute('data-theme', next)`;
  - `saveTheme(storage, next, new Date())`.

  A failed save is ignored: the switch still works for this visit and no message is shown.

**`ThemeToggle`** (`app-theme-toggle`):
- Injects `ThemeStore`. `isDark = computed(() => store.theme() === 'dark')`.
- Template: `<button type="button" aria-label="Dark mode" [attr.aria-pressed]="isDark()" (click)="store.toggle()">`. The `aria-label` stays the same; `aria-pressed` gives the state.
- Inside the button: `<app-icon name="moon" />` when dark, `<app-icon name="sun" />` when light.
- Classes: `size-11 rounded-full grid place-items-center`. Light: `border border-line text-muted hover:text-accent`. Dark: `bg-accent text-on-accent`. So the state shows by icon and fill, not colour alone.

**`src/app/habits/today-progress.ts`** (no Angular):
- `countDoneToday(habits: readonly Habit[], today: string): number` — how many habits have `today` in `completedDates`.
- `describeProgress(done: number, total: number): string` — `"<done> of <total> done"`, e.g. `"2 of 3 done"`, `"0 of 1 done"`.
- `isAllDone(done: number, total: number): boolean` — `total > 0 && done >= total`.

**`TodayProgressCard`**:
- `done = computed(() => countDoneToday(store.habits(), store.today()))` and `total = computed(() => store.habits().length)`.
- Template: a `Card` holding:
  - a title "Today";
  - `<p aria-live="polite">{{ describeProgress(done, total) }}</p>`;
  - `<app-progress-bar [value]="done()" [max]="total()" [label]="<done> of <total> habits done today" />`;
  - when `isAllDone`: `<p>` with the sparkles icon and "All done for today!", with `motion-safe:animate-bounce-once`.
- Rendered by `HabitsPage` only when there is at least one habit.

**`HabitRow`** (selector, inputs `habit`/`isDone`, outputs `doneChange`/`deleteConfirmed`, and the confirm logic unchanged):
- **Card:** the row's outer `<div>` is the card: `rounded-2xl border p-4`, with `bg-card border-line` when not done and `bg-accent-soft border-accent` when done.
- **Checkbox:** `<input type="checkbox">`, same `aria-label` ("Done today: <name>") and `(change)`, styled `peer size-11 appearance-none rounded-xl border-2 border-accent checked:bg-accent`. A `check` icon is overlaid (`text-on-accent`, hidden unless `peer-checked`). The box gets `motion-safe:animate-pop` while `justTicked()` and `isDone()` are both true.
- **`justTicked = signal(false)`:** set to `true` in the change handler when the box becomes checked, and to `false` when it is unchecked. It is never set on load, so habits already done don't animate when the page opens.
- **Name:** interpolated (ANG-10); when done, `line-through text-muted`. Next to it, when done, a chip with the check icon and the text "Done" (`bg-card text-accent rounded-full`).
- **Streak badge:** a pill (`bg-streak-soft text-streak-ink rounded-full`) holding the flame icon (`text-streak`, or `text-muted` when the current streak is 0), `<span class="sr-only">Current streak: </span>`, and `formatDays(current)`. Under it, `<p class="text-sm text-muted">Longest: {{ formatDays(longest) }}</p>`. `formatDays` is unchanged ("1 day" / "N days"). The row's text is therefore "Current streak: 3 days" … "Longest: 5 days".
- **Bin button:** `#deleteButton`, `type="button"`, `aria-label="Delete <name>"`, `size-11`, `text-muted hover:text-danger`, trash icon only (no visible text), always visible.
- **Confirm:** the existing confirm, inside the card on its own line on narrow screens: `Delete "<name>"?`, then "Yes" (`bg-danger text-on-danger`) and `#noButton` "No" (`border-line`). Its focus moves are unchanged.

**`HabitsPage` empty state** — `<app-card>` with the sprout icon, `<h2>No habits yet</h2>`, and `<p>` with the arrow-up icon and "Add your first habit above to get started."

**`src/app/heatmap/heatmap-grid.ts`** adds:
- `interface MonthLabel { text: string; span: number }`.
- `buildMonthLabels(rows: (string | null)[][]): MonthLabel[]` — takes `buildHeatmapRows`'s rows.
  - A column **starts a month** when one of its non-null keys ends in `-01` (that month), and column 0 always starts a group (the month of its key ending in `-01` if it has one, else of its first non-null key).
  - Each group runs from its start column to the next start, and `span` is its column count.
  - `text` is the month's short English name from a constant array (`'Jan'` … `'Dec'`), taken from the key's month digits (no `Date`, no locale). The first group's `text` is `''` when its `span` is less than 2.
  - The spans always add up to the number of columns.
- Examples:
  - Today `'2026-12-22'` → `[{Oct,4},{Nov,5},{Dec,4}]`.
  - Today `'2027-01-12'` → `[{'',1},{Nov,5},{Dec,4},{Jan,3}]`.

**`src/app/heatmap/heatmap-summary.ts`** (new, no Angular):
- `interface BestDay { date: string; done: number }` and `interface HeatmapSummary { activeDays: number; bestDay: BestDay | null }`.
- `summarizeHeatmap(days: readonly string[], habits: readonly Habit[]): HeatmapSummary`:
  - `activeDays` is the number of `days` with `countDoneOn(day, habits) > 0`.
  - `bestDay` is the day with the highest count, the latest one on a tie, or `null` when no day has a count above 0.
  - For one picked habit, the page passes `[habit]`.

**`src/app/heatmap/heatmap-labels.ts`** adds:
- `describeActiveDays(activeDays: number, totalDays: number): string` → `"Days with a habit done: <n> of <total>"`.
- `describeDaysDone(daysDone: number, totalDays: number): string` → `"Days done: <n> of <total>"`.
- `describeBestDay(day: string, done: number, total: number): string` → `"Best day: <day> (<done> of <total>)"`. `day` is already formatted by the page with `'EEE, MMM d'` (`en-US`) after `localDateKeyToDate`.
- `NO_DAYS_DONE_TEXT = 'No habits done in the last 12 weeks yet.'`

**`HeatmapPage`** changes (everything else as TASK-5):
- `monthLabels = computed(() => buildMonthLabels(buildHeatmapRows(store.today())))`.
- `summary = computed(() => summarizeHeatmap(buildHeatmapDays(store.today()), selectedHabit() ? [selectedHabit()] : store.habits()))`.
- `summaryLines` (computed) gives the text lines:
  - `bestDay === null` → `[NO_DAYS_DONE_TEXT]`;
  - one habit → `[describeDaysDone(activeDays, HEATMAP_DAYS)]`;
  - all habits → `[describeActiveDays(activeDays, HEATMAP_DAYS), describeBestDay(…, done, habits.length)]`.
- **Table:**
  - wrapped `mx-auto w-fit`;
  - the new `<thead aria-hidden="true"><tr><td></td>` row has one `<th scope="col" [attr.colspan]="label.span" class="text-left text-xs font-normal text-muted">{{ label.text }}</th>` per label;
  - cells use `size-3.5 sm:size-4`, `border-spacing-[3px] sm:border-spacing-1`, and `focus:outline-2 focus:outline-offset-2 focus:outline-accent`.
- **Shades:** `SHADE_CLASSES = { 0: 'bg-heat-0', 1: 'bg-heat-1', 2: 'bg-heat-2', 3: 'bg-heat-3' }`, and `TODAY_RING_CLASSES = 'ring-2 ring-ink'`. The legend swatches use the same map.
- **Summary:** `<div class="flex flex-col gap-1 text-sm">`, one `<p>` per summary line. Not a live region.
- **Empty state:** `<app-card>` with the calendar icon, `<h2>Nothing to show yet</h2>`, and `<p>Add a habit on the <a routerLink="/" class="text-accent underline">Habits page</a> to see your calendar.</p>`. Then a pill link `<a routerLink="/" class="… bg-accent text-on-accent">Go to Habits</a>`.

**`App`** template:
- `<header class="mx-auto flex max-w-xl flex-wrap items-center gap-x-3 gap-y-2 px-4 pt-6 sm:px-6">`, in this DOM order (which is also the visual and keyboard order):
  - `<span class="flex w-full items-center gap-2 text-lg font-extrabold sm:w-auto">` holding the logo icon (`text-accent`) and "Habit Tracker";
  - then `<nav aria-label="Main" class="flex gap-2 sm:ml-auto">` with the two links;
  - then `<app-theme-toggle class="ml-auto sm:ml-0" />`.
- **Result:** below `sm`, the name fills row 1, and the nav (left) and the switch (right) share row 2. From `sm`, everything is in one row: name, then the nav and the switch at the right. No `order` utilities are used, so what is seen and what Tab follows never differ.
- **Each link:** `rounded-full px-4 py-2 font-medium`, plus `routerLinkActive="bg-accent text-on-accent font-bold"`, and `text-muted` when inactive.
- **Pages' `<main>`:** `mx-auto flex max-w-xl flex-col gap-4 px-4 py-6 sm:px-6`. Each `h1` is `text-2xl font-extrabold`.

**`HabitStore`, `Habit`, `habit-storage.ts`, `streak.ts`, `local-date.ts`, routes, the habits' saved format**: unchanged (the theme code only imports `EXPIRY_DAYS` from `habit-storage.ts` and the `HABIT_STORAGE` token from `habit-store.ts`).

## Data flow

1. The app opens.
   - Before Angular starts, the CSS uses the device's light or dark setting.
   - `HabitStore` loads habits and fixes `today` (unchanged).
   - The header creates `ThemeStore`. If a theme choice is saved, it sets `data-theme` on `<html>`, so the page switches to it at once, and it saves the choice again to restart its 365-day count.
2. **Light/dark button:** a press → `ThemeStore.toggle()` → `data-theme` is set to the other theme and saved. The button's icon, fill and `aria-pressed` follow `theme()`. With no choice saved, a change to the device setting updates the page through the CSS, and the button through the `matchMedia` listener.
3. **Habits page:** `TodayProgressCard` computes `done`/`total` from `store.habits()` and `store.today()`. Each `HabitRow` gets `habit` and `isDone` as today.
4. **Ticking a box:**
   - `HabitRow` sets `justTicked` and emits `doneChange(true)`;
   - `HabitsPage` calls `store.setDoneToday` (unchanged), which updates `store.habits()`;
   - the row's `isDone` flips, so the card changes to its done look and the box pops;
   - `TodayProgressCard` recomputes, and the live region announces "2 of 3 done";
   - at all done, the celebration line appears.
5. **Delete:** the bin button → the existing confirm → Yes → `deleteConfirmed` → `store.remove` and the form is refocused (unchanged). No → the confirm closes and focus returns to the bin button (unchanged).
6. **Calendar:** `rows`, `monthLabels`, `summary` and the legend are computed from `store.habits()`, `store.today()` and `selectedHabitId()`. Changing the picker recomputes the summary.

## Error handling

- No new failure paths for habits: the new habit and calendar code only reads data already loaded and checked by `loadHabits`. The theme choice has its own, below.
- The save-failed alert keeps its text, `role="alert"` and place, styled `bg-danger-soft text-danger border-danger`.
- `describeProgress`/`ProgressBar` with `total` 0: never shown (the empty state replaces the card), and the bar's width guard returns 0.
- `buildMonthLabels` with any 84-day window always returns spans that add up to the column count. `summarizeHeatmap` with no habits or no completions returns `{ activeDays: 0, bestDay: null }`.
- If the browser doesn't support `prefers-color-scheme`, the light values apply until the switch is used.
- **Theme storage:**
  - blocked storage, or a failed read → no saved choice, so the app follows the device;
  - a failed write → the switch still works for this visit;
  - a malformed or expired saved value → ignored, and an expired one is removed.

  No error message is shown for any of these, because the choice is a convenience and no habit data is at risk.
- `light-dark()` needs a current browser (Chrome 123, Firefox 120, Safari 17.5 or newer). Older browsers aren't supported by this learning project. This is recorded in the README's look-and-feel note.

## Testing

All through `ng test` (Vitest with jsdom). The in-memory `Storage` comes through `HABIT_STORAGE`, and fixed local dates come from `vi.useFakeTimers()` / `vi.setSystemTime(new Date(2026, 11, 22, 9, 0))` where a date matters, as in TASK-5. No test touches real `localStorage` or depends on another test.

- **`theme-preference.spec.ts`** (new), with the in-memory storage:
  - `loadTheme`:
    - nothing saved → `null`;
    - a saved `'dark'` → `'dark'`;
    - bad JSON, an unknown theme value, or a missing `savedAt` → `null`;
    - saved exactly 365 days ago → kept;
    - older than 365 days → `null`, and the key is removed;
    - `shouldFailReads` → `null`, no throw.
  - `saveTheme` writes the key with `theme` and `savedAt`; `shouldFailWrites` → `false`, no throw.
  - `nextTheme` flips both ways.
- **`theme-store.spec.ts`** (new). Uses the in-memory storage through `HABIT_STORAGE`, and `window.matchMedia` stubbed with `vi.stubGlobal` where needed. Removes `data-theme` from `<html>` after each test.
  - No saved choice, device dark → `theme()` is `'dark'` and `<html>` has no `data-theme`.
  - No saved choice, no `matchMedia` → `'light'`.
  - Saved `'light'` on a dark device → `'light'`, `data-theme="light"`, and `savedAt` is refreshed.
  - `toggle()` → the theme flips, `data-theme` is set, and the choice is saved.
  - `toggle()` with `shouldFailWrites` → still flips.
  - No saved choice and the stubbed device setting fires `change` → `theme()` follows. Once a choice is made, a device change doesn't alter `theme()`.
- **`theme-toggle.spec.ts`** (new, AC7/AC9):
  - the button is named "Dark mode";
  - `aria-pressed` is `"false"` with the sun icon in light, and `"true"` with the moon icon in dark;
  - a click flips both and saves the choice;
  - it is a native `<button>`, so Enter and Space work.
- **`today-progress.spec.ts`** (new, AC10):
  - `countDoneToday`: 0 of 3; 2 of 3 when two habits have today; a habit with only yesterday doesn't count;
  - `describeProgress(2, 3)` → `"2 of 3 done"` and `(0, 1)` → `"0 of 1 done"`;
  - `isAllDone`: `(3,3)` true, `(2,3)` false, `(0,0)` false.
- **`today-progress-card.spec.ts`** (new, AC3):
  - with 3 habits, 1 done, it shows "1 of 3 done" in an `aria-live="polite"` element, and the progressbar has `aria-valuenow="1"` and `aria-valuemax="3"`;
  - `store.setDoneToday` on a second habit → "2 of 3 done" and `aria-valuenow="2"`;
  - all done → "All done for today!" is shown, and not before.
- **`heatmap-grid.spec.ts`** — `buildMonthLabels` (AC10):
  - today `'2026-12-22'` → `[{Oct,4},{Nov,5},{Dec,4}]`;
  - today `'2027-01-12'` → the first label is `''` with span 1, then `Nov, Dec, Jan`;
  - for several todays (including a Sunday and a year end), the spans add up to the column count, and a first label with span 1 is always blank.
- **`heatmap-summary.spec.ts`** (new):
  - no habits → `{0, null}`;
  - completions on three days → `activeDays` 3;
  - best day is the highest count, and the latest on a tie;
  - days outside the window are ignored;
  - one habit → its own days done.
- **`heatmap-labels.spec.ts`** — the three new sentences, and the "none yet" text.
- **`heatmap-page.spec.ts`**:
  - AC6: the grid is inside a `w-fit mx-auto` wrapper;
  - the `thead` shows "Oct", "Nov", "Dec" for 2026-12-22, and their colspans add up to 13;
  - the summary shows "Days with a habit done: N of 84" and "Best day: …";
  - picking one habit → "Days done: N of 84";
  - no completions → the "none yet" line;
  - AC5: the empty state has "Nothing to show yet", a link to `/` and the "Go to Habits" link;
  - the ring test keeps checking `ring-2`, and shade tests check `data-level` (unchanged).
- **`habit-row.spec.ts`**:
  - AC2: the checkbox, name, badge text "3 days", sr-only "Current streak:" and "Longest: 5 days";
  - AC3: done → `line-through`, the "Done" chip, and the accent-soft card; not done → neither;
  - the pop class appears after ticking, not when created already done;
  - AC4: the bin button is labelled "Delete Drink water"; No → still there and focus back on the bin; Yes emits `deleteConfirmed` (existing tests, updated selectors);
  - the old class assertions (`text-gray-500`, `p.text-gray-500`, the "·" sentence) are updated to the new markup.
- **`habits-page.spec.ts`**:
  - AC5: empty → "No habits yet" and "Add your first habit above to get started.";
  - with habits → the progress card is present;
  - the streak text assertions are updated to the badge and "Longest" text;
  - every behaviour test (add, tick, delete, refocus, save-failed) passes unchanged.
- **`app.spec.ts`**:
  - AC1: the header shows "Habit Tracker" and the "Dark mode" button on both pages;
  - the active link has `aria-current="page"` and `font-bold` (the `underline` assertions become `bg-accent`);
  - the other tests are unchanged.
- **`icon.spec.ts`, `progress-bar.spec.ts`** (new, small):
  - every icon name renders an `svg` with `aria-hidden="true"`;
  - the progress bar's aria values, and its width at 0, 50 and 100%, and with `max` 0.
- **Manual checks before the PR** (jsdom can't do these):
  - in browser dev tools, emulate dark mode, reduced motion, and a 360px-wide viewport on both pages: no sideways scroll, every action usable, and no animation with reduced motion (AC7, AC8);
  - with the device in light and then in dark: the switch flips the theme both ways, a reload keeps the choice, and at 360px the header shows the name on one row and the nav and the switch on the next;
  - Tab through both pages: every control is reachable and shows the outline (AC9);
  - check the token pairs above with a contrast checker, in both themes, whether picked by the device or by the switch.
- **Checks before a PR** (ANG-11, ANG-12): `npm test`, `npm run lint` (the template accessibility rules stay on), `npm run build` and `npx prettier --check .` all pass.

## Out of scope

- New features or data: reminders, goals, categories, accounts, sync.
- Changing how streaks or completions are calculated or stored, or the habits' saved format.
- A "follow my device" choice once a theme has been picked. The switch has two choices only.
- Keeping the theme choice in step across devices or browsers.
- Avoiding the split-second flash of the device's theme on opening when the saved choice differs. That would need a script before Angular starts.
- An undo-after-delete message.
- Third-party UI component libraries, icon libraries or web fonts.
- Updating "today" at midnight while the app stays open (unchanged from TASK-3).
- Remembering the Calendar's "Show" choice (unchanged from TASK-5).
