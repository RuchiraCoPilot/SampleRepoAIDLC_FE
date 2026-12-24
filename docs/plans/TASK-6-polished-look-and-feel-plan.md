# Polished look and feel Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle the Angular habit tracker (Habits and Calendar pages) as a bright, playful, accessible app with one shared palette, light and dark themes (device setting, plus a remembered header switch), habit cards with a big tick and streak badge, a "Today" progress card, a safer delete, friendly empty states, and a calendar with month labels and a summary — without changing how habits are stored or counted.

**Architecture:** One `@theme` palette in `src/styles.css`, each colour written once as `light-dark(<light>, <dark>)`; the page's `color-scheme` (device by default, or `data-theme` on `<html>` once the switch is used) picks the value, so templates never use `dark:`. Repeated pieces become shared presentational components (`Card`, `Icon`, `ProgressBar`). The switch is a pure `theme-preference.ts`, a root `ThemeStore` and a `ThemeToggle` button. Every new calculation (today's progress, month labels, calendar summary) is plain TypeScript outside components (ANG-04).

**Tech Stack:** Angular 22 (standalone, zoneless, `OnPush`, signals, `@angular/router`), TypeScript `~6.0` strict, Tailwind CSS 4, Vitest + jsdom through `ng test`, angular-eslint, Prettier. No new packages.

**Spec:** `docs/specs/TASK-6-polished-look-and-feel-design.md` (approved at commit `076adb07b6a4cde9f49b0a3942154381b07ec622`)

## Global Constraints

Every task's requirements include these (values copied from the design; the repo has no `CLAUDE.md` or `.claude/` folder, so its Project Context is its README and the earlier designs, and it follows the org `frontend/angular` conventions, ANG-01 to ANG-15):

- Styling is Tailwind CSS 4 utility classes in templates only (ANG-14): no `dark:` variants, no custom CSS class file, no UI library, icon library or web font. The only custom CSS is `src/styles.css` (the `@theme` palette, two keyframes, and the base layer). Templates use only the named tokens (`bg-page`, `bg-card`, `text-ink`, `text-muted`, `border-line`, `bg-accent`, `text-on-accent`, `bg-accent-soft`, `text-streak`, `text-streak-ink`, `bg-streak-soft`, `text-danger`, `bg-danger`, `text-on-danger`, `bg-danger-soft`, `bg-heat-0` to `bg-heat-3`, …), never stock colours such as `gray-500` or `blue-600`.
- Look: bright and playful — violet accent, orange streak badge, `rounded-2xl` cards, pill nav and buttons, system font stack. App name in the header is exactly `Habit Tracker` (plain text, not a heading: each page's `h1` stays its only `h1`).
- Theme: `light-dark()` tokens; `:root { color-scheme: light dark }`, `:root[data-theme='light'] { color-scheme: light }`, `:root[data-theme='dark'] { color-scheme: dark }`. `data-theme` is set on `<html>` only once a choice exists. No script in `index.html` (WEB-38). Needs Chrome 123, Firefox 120 or Safari 17.5 (stated in the README).
- Theme storage: its own key `habit-tracker-theme`, value `{ "theme": "light" | "dark", "savedAt": "<ISO timestamp>" }`, read and written through the existing `HABIT_STORAGE` token, expiring after `EXPIRY_DAYS` (365, imported from `habit-storage.ts`) without use and refreshed on every open (WEB-53, WEB-55). Reads and writes never throw; a failed write is ignored and shows no message. The theme has two states only, light and dark.
- Copy (exact): `Habit Tracker`; nav links `Habits` and `Calendar`; button `aria-label="Dark mode"` with `aria-pressed`; `Today`; `<done> of <total> done`; `All done for today!`; `No habits yet`; `Add your first habit above to get started.`; `Nothing to show yet`; `Go to Habits`; `Longest: <N day|N days>`; sr-only `Current streak: `; `Days with a habit done: <n> of <total>`; `Days done: <n> of <total>`; `Best day: <EEE, MMM d> (<done> of <total>)`; `No habits done in the last 12 weeks yet.`; the delete confirm text `Delete "<name>"?` with `Yes` / `No`; bin button `aria-label="Delete <name>"`.
- Accessibility: every icon is `aria-hidden="true"`; tick and bin targets are 44px (`size-11`); state is never colour alone (check mark, `Done` chip, strike-through, filled active pill, sun/moon icon plus fill); text pairs meet WCAG AA 4.5:1 in both themes, icons and the focus outline 3:1; one global `:focus-visible` outline in the accent colour; every animation is `motion-safe:` only; the tick pop plays only when ticked in this visit, never on load. Names and user text are rendered by interpolation only (ANG-10).
- Phone (360px): page padding `px-4`, card padding `p-4` (`sm:p-5`), heatmap squares `size-3.5` below `sm` and `sm:size-4`, header wraps with the name on row 1 and the nav plus switch on row 2; DOM, visual and Tab order always match (no `order-*` utilities).
- Unchanged: `Habit`, `HabitStore`, `habit-storage.ts` (no version bump), `streak.ts`, `local-date.ts`, the routes, the habits' saved format, the heatmap's keyboard behaviour and 84-day window, and every behaviour test.
- Angular rules: standalone components, every component `OnPush`, local state in signals, no `any`, no `console.log`, specs next to the code, the in-memory `Storage` from `src/app/habits/testing/memory-storage.ts` provided through `HABIT_STORAGE`, fixed dates through `vi.useFakeTimers({ toFake: ['Date'] })` + `vi.setSystemTime(new Date(2026, 11, 22, 9, 0))`. No test touches real `localStorage`.
- The security conventions in `.claude/conventions/design/security/` are never relaxed.
- Before a PR: `npm test`, `npm run lint`, `npm run build` and `npx prettier --check .` all pass (ANG-11, ANG-12). Commit messages follow Conventional Commits (`type(scope): subject`).

## Review Focus

Inputs and conditions the design implies but no acceptance criterion exercises, most likely first. Each has its test in the task that owns the code.

- A saved theme value that is malformed, has an unknown theme, is expired, or sits in blocked storage: the app follows the device and nothing throws (Tasks 3 and 4).
- A habit name containing HTML (`<b>bold</b>`) in the new card, the bin button's `aria-label` and the confirm line: shown as plain text, never as markup (Task 9).
- Calendar windows that cross a year end, start on a Sunday, or begin in a month's last days: month-label spans always add up to 13 and a one-column first label is blank (Task 11).
- Nothing done in the 12 weeks, one habit picked, and a tie for the best day: the summary says the right line and picks the latest tied day (Tasks 12 and 13).
- A habit already done when the page opens must not pop, and unticking clears the pop; the device's setting changing after the user has picked a theme must not change the theme (Tasks 4 and 9).

## Repo map

| Order | Repo               | Tasks | What changes                                                                                                                                                                                                                       |
| ----- | ------------------ | ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | SampleRepoAIDLC_FE | 1–14  | Palette in `styles.css`; shared `Card`/`Icon`/`ProgressBar`; theme preference, store and header switch; app shell; today's progress (pure + card); habit card; Habits page; month labels, calendar summary and Calendar page; README |

## Repo 1: SampleRepoAIDLC_FE

All paths below are relative to the repo root (the app lives at `.`; sources are under `src/app/`). Only this repo changes and the app calls no backend, so nothing crosses a repo boundary. Package check done while planning: this plan adds no package, so there is nothing to look up on a registry and no `New dependencies` section. No task produces generated files, so no `.gitignore` change is needed. Colour contrast was pre-computed while planning for every pair the design lists (all between 4.80:1 and 19.28:1 in both themes, lowest `accent` on `accent-soft` in light mode), so no token needs nudging; Task 14 re-checks them in a real contrast tool.

### Task 1 [SampleRepoAIDLC_FE]: Theme palette, dark-mode switch hook and base styles

**Files:**

- Modify: `src/styles.css`

**Interfaces:**

- Consumes: nothing.
- Produces: the Tailwind colour utilities named in Global Constraints (e.g. `bg-card`, `text-accent`, `bg-heat-2`), `motion-safe:animate-pop`, `motion-safe:animate-bounce-once`, and the `data-theme` hook on `<html>` that Task 4 sets.

- [ ] **Step 1: Confirm the baseline is green.** Run `npm ci`, then `npm test`, `npm run lint` and `npm run build`. Expected: all pass before any change (if not, stop and report).

- [ ] **Step 2: Replace `src/styles.css`** with exactly this (token values are the design's table, light / dark):

```css
@import 'tailwindcss';

@theme {
  --color-page: light-dark(#f5f3ff, #020617);
  --color-card: light-dark(#ffffff, #0f172a);
  --color-ink: light-dark(#0f172a, #f8fafc);
  --color-muted: light-dark(#475569, #cbd5e1);
  --color-line: light-dark(#ddd6fe, #334155);
  --color-accent: light-dark(#7c3aed, #a78bfa);
  --color-on-accent: light-dark(#ffffff, #0f172a);
  --color-accent-soft: light-dark(#ede9fe, #2e1065);
  --color-streak: light-dark(#ea580c, #fb923c);
  --color-streak-ink: light-dark(#9a3412, #fed7aa);
  --color-streak-soft: light-dark(#ffedd5, #431407);
  --color-danger: light-dark(#b91c1c, #fca5a5);
  --color-on-danger: light-dark(#ffffff, #0f172a);
  --color-danger-soft: light-dark(#fef2f2, #450a0a);
  --color-heat-0: light-dark(#e2e8f0, #1e293b);
  --color-heat-1: light-dark(#ddd6fe, #4c1d95);
  --color-heat-2: light-dark(#a78bfa, #7c3aed);
  --color-heat-3: light-dark(#6d28d9, #c4b5fd);

  --animate-pop: pop 200ms ease-out;
  --animate-bounce-once: bounce-once 600ms ease-out 1;

  @keyframes pop {
    0%,
    100% {
      transform: scale(1);
    }
    50% {
      transform: scale(1.15);
    }
  }

  @keyframes bounce-once {
    0%,
    100% {
      transform: translateY(0);
    }
    40% {
      transform: translateY(-6px);
    }
  }
}

@layer base {
  :root {
    color-scheme: light dark;
  }
  :root[data-theme='light'] {
    color-scheme: light;
  }
  :root[data-theme='dark'] {
    color-scheme: dark;
  }
  body {
    @apply bg-page text-ink;
  }
  :focus-visible {
    @apply outline-2 outline-offset-2 outline-accent;
  }
}
```

The base layer uses `@apply` (a Tailwind utility, so still no second styling approach) so the tokens it needs are always emitted.

- [ ] **Step 3: Verify the build keeps the tokens.** Run `npm run build`, then `grep -rl "light-dark(" dist` and `grep -rho "\-\-color-accent[^;]*" dist | head -1`. Expected: the build passes, at least one CSS file contains `light-dark(`, and `--color-accent` is defined. Run `npm test` — all existing tests still pass (no template uses the tokens yet).

- [ ] **Step 4: Commit**

```bash
git add src/styles.css
git commit -m "feat(theme): add shared light/dark palette, animations and base styles"
```

### Task 2 [SampleRepoAIDLC_FE]: Shared `Icon`, `Card` and `ProgressBar`

**Files:**

- Create: `src/app/shared/icon.ts`, `src/app/shared/card.ts`, `src/app/shared/progress-bar.ts`
- Test: `src/app/shared/icon.spec.ts`, `src/app/shared/card.spec.ts`, `src/app/shared/progress-bar.spec.ts`

**Interfaces:**

- Consumes: the tokens from Task 1.
- Produces:
  - `ICON_NAMES` (readonly tuple) and `type IconName = 'logo' | 'check' | 'plus' | 'trash' | 'flame' | 'sparkles' | 'sprout' | 'calendar' | 'arrow-up' | 'sun' | 'moon'`; `Icon` (`app-icon`): `readonly name = input.required<IconName>()`. Renders one `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" class="size-full">`; the host is `inline-flex shrink-0`, sized by the caller's classes (e.g. `class="size-5"`).
  - `Card` (`app-card`): content projection only; host classes `block rounded-2xl bg-card p-4 shadow-sm sm:p-5`.
  - `ProgressBar` (`app-progress-bar`): `readonly value = input.required<number>()`, `readonly max = input.required<number>()`, `readonly label = input.required<string>()`. One `role="progressbar"` element with `aria-valuemin="0"`, `aria-valuemax`, `aria-valuenow`, `aria-valuetext` and `aria-label` both set to `label()`; its fill width is `max() > 0 ? value() / max() * 100 : 0` percent, clamped to 0–100.

- [ ] **Step 1: Write the failing tests.**

`icon.spec.ts`:

```ts
import { TestBed } from '@angular/core/testing';
import { ICON_NAMES, Icon } from './icon';

describe('Icon', () => {
  it.each([...ICON_NAMES])('renders a hidden svg for "%s"', async (name) => {
    const fixture = TestBed.createComponent(Icon);
    fixture.componentRef.setInput('name', name);
    await fixture.whenStable();
    const svg = (fixture.nativeElement as HTMLElement).querySelector('svg');
    expect(svg).not.toBeNull();
    expect(svg?.getAttribute('aria-hidden')).toBe('true');
    expect(svg?.getAttribute('focusable')).toBe('false');
    expect(svg?.children.length).toBeGreaterThan(0);
  });
});
```

`card.spec.ts`:

```ts
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Card } from './card';

@Component({ imports: [Card], template: '<app-card><p>Inside</p></app-card>' })
class Host {}

describe('Card', () => {
  it('shows its content in a rounded card', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const card = (fixture.nativeElement as HTMLElement).querySelector('app-card') as HTMLElement;
    expect(card.textContent).toContain('Inside');
    expect(card.classList).toContain('rounded-2xl');
    expect(card.classList).toContain('bg-card');
  });
});
```

`progress-bar.spec.ts`:

```ts
import { TestBed } from '@angular/core/testing';
import { ProgressBar } from './progress-bar';

async function render(value: number, max: number) {
  const fixture = TestBed.createComponent(ProgressBar);
  fixture.componentRef.setInput('value', value);
  fixture.componentRef.setInput('max', max);
  fixture.componentRef.setInput('label', `${value} of ${max} habits done today`);
  await fixture.whenStable();
  const root = fixture.nativeElement as HTMLElement;
  return {
    bar: root.querySelector('[role="progressbar"]') as HTMLElement,
    fill: root.querySelector('[role="progressbar"] > div') as HTMLElement,
  };
}

describe('ProgressBar', () => {
  it('exposes its numbers and a readable label', async () => {
    const { bar } = await render(2, 3);
    expect(bar.getAttribute('aria-valuemin')).toBe('0');
    expect(bar.getAttribute('aria-valuemax')).toBe('3');
    expect(bar.getAttribute('aria-valuenow')).toBe('2');
    expect(bar.getAttribute('aria-valuetext')).toBe('2 of 3 habits done today');
  });

  it.each([
    [0, 4, '0%'],
    [2, 4, '50%'],
    [4, 4, '100%'],
    [9, 4, '100%'],
    [1, 0, '0%'],
  ])('fills %i of %i to %s', async (value, max, width) => {
    const { fill } = await render(value, max);
    expect(fill.style.width).toBe(width);
  });
});
```

- [ ] **Step 2: Run to verify they fail.** Run `npx ng test --watch=false --include "src/app/shared/**/*.spec.ts"`. Expected: FAIL (modules not found).

- [ ] **Step 3: Implement the three components.**
  - `icon.ts`: export `ICON_NAMES` as a `const` tuple and derive `IconName` from it. The template is one `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" class="size-full">` holding an `@switch (name())` whose cases are these hand-written shapes (all 24×24):
    - `logo`: `<rect x="3" y="3" width="18" height="18" rx="6" /><path d="M8 12.5l3 3 5-6.5" />`
    - `check`: `<path d="M5 12.5l4.5 4.5L19 7" />`
    - `plus`: `<path d="M12 5v14M5 12h14" />`
    - `trash`: `<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 002 2h6a2 2 0 002-2l1-12M9 7V4h6v3" />`
    - `flame`: `<path fill="currentColor" stroke="none" d="M12 2c1 3.5 5 5.5 5 10a5 5 0 01-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-5 1-8.5z" />`
    - `sparkles`: `<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z" />`
    - `sprout`: `<path d="M12 21v-9M12 12c0-4 3-6 7-6 0 4-3 6-7 6zM12 14c0-3-2.5-5-6-5 0 3 2.5 5 6 5z" />`
    - `calendar`: `<rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" />`
    - `arrow-up`: `<path d="M12 19V5M6 11l6-6 6 6" />`
    - `sun`: `<circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />`
    - `moon`: `<path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z" />`

    Component `host: { class: 'inline-flex shrink-0' }`.

  - `card.ts`: `template: '<ng-content />'`, `host: { class: 'block rounded-2xl bg-card p-4 shadow-sm sm:p-5' }`.
  - `progress-bar.ts`: `percent = computed(...)` as above; template is `<div role="progressbar" class="h-3 w-full overflow-hidden rounded-full bg-accent-soft" aria-valuemin="0" [attr.aria-valuemax]="max()" [attr.aria-valuenow]="value()" [attr.aria-valuetext]="label()" [attr.aria-label]="label()"><div class="h-full rounded-full bg-accent motion-safe:transition-[width]" [style.width.%]="percent()"></div></div>`.
    All three are standalone and `OnPush`.

- [ ] **Step 4: Run to verify they pass.** Same command. Expected: PASS. Then `npm run lint`.

- [ ] **Step 5: Commit**

```bash
git add src/app/shared
git commit -m "feat(shared): add Icon, Card and ProgressBar components"
```

### Task 3 [SampleRepoAIDLC_FE]: Pure theme preference (`theme-preference.ts`)

**Files:**

- Create: `src/app/theme/theme-preference.ts`
- Test: `src/app/theme/theme-preference.spec.ts`

**Interfaces:**

- Consumes: `EXPIRY_DAYS` from `../habits/habit-storage`; `createMemoryStorage` (tests).
- Produces: `type Theme = 'light' | 'dark'`; `THEME_STORAGE_KEY = 'habit-tracker-theme'`; `loadTheme(storage: Storage, now: Date): Theme | null` (never throws; `null` when nothing is saved, reading fails, the value isn't JSON of the shape `{ theme: Theme, savedAt: <parseable string> }`, or `savedAt` is more than `EXPIRY_DAYS` days before `now` — in that case it also removes the key, ignoring a failure); `saveTheme(storage: Storage, theme: Theme, now: Date): boolean` (writes `{ theme, savedAt: now.toISOString() }`, `false` on failure, never throws); `nextTheme(theme: Theme): Theme`.

- [ ] **Step 1: Write the failing tests** in `theme-preference.spec.ts`:

```ts
import { EXPIRY_DAYS } from '../habits/habit-storage';
import { createMemoryStorage } from '../habits/testing/memory-storage';
import { loadTheme, nextTheme, saveTheme, THEME_STORAGE_KEY } from './theme-preference';

const NOW = new Date(2026, 11, 22, 9, 0);
const MS_PER_DAY = 24 * 60 * 60 * 1000;

function saved(theme: unknown, savedAt: unknown): string {
  return JSON.stringify({ theme, savedAt });
}

describe('loadTheme', () => {
  it('returns null when nothing is saved', () => {
    expect(loadTheme(createMemoryStorage(), NOW)).toBeNull();
  });

  it.each(['light', 'dark'] as const)('returns a saved %s', (theme) => {
    const storage = createMemoryStorage();
    storage.setItem(THEME_STORAGE_KEY, saved(theme, NOW.toISOString()));
    expect(loadTheme(storage, NOW)).toBe(theme);
  });

  it.each([
    ['not json', 'not json'],
    ['an unknown theme', saved('blue', NOW.toISOString())],
    ['a missing savedAt', JSON.stringify({ theme: 'dark' })],
    ['an unparseable savedAt', saved('dark', 'yesterday')],
    ['a non-object', '"dark"'],
  ])('ignores %s', (_name, raw) => {
    const storage = createMemoryStorage();
    storage.setItem(THEME_STORAGE_KEY, raw);
    expect(loadTheme(storage, NOW)).toBeNull();
  });

  it('keeps a choice saved exactly EXPIRY_DAYS days ago', () => {
    const storage = createMemoryStorage();
    const savedAt = new Date(NOW.getTime() - EXPIRY_DAYS * MS_PER_DAY).toISOString();
    storage.setItem(THEME_STORAGE_KEY, saved('dark', savedAt));
    expect(loadTheme(storage, NOW)).toBe('dark');
  });

  it('drops and removes a choice older than EXPIRY_DAYS days', () => {
    const storage = createMemoryStorage();
    const savedAt = new Date(NOW.getTime() - (EXPIRY_DAYS * MS_PER_DAY + 1)).toISOString();
    storage.setItem(THEME_STORAGE_KEY, saved('dark', savedAt));
    expect(loadTheme(storage, NOW)).toBeNull();
    expect(storage.getItem(THEME_STORAGE_KEY)).toBeNull();
  });

  it('returns null without throwing when reading fails', () => {
    const storage = createMemoryStorage();
    storage.shouldFailReads = true;
    expect(loadTheme(storage, NOW)).toBeNull();
  });
});

describe('saveTheme', () => {
  it('writes the theme and when it was saved', () => {
    const storage = createMemoryStorage();
    expect(saveTheme(storage, 'dark', NOW)).toBe(true);
    expect(JSON.parse(storage.getItem(THEME_STORAGE_KEY) ?? '')).toEqual({
      theme: 'dark',
      savedAt: NOW.toISOString(),
    });
  });

  it('returns false without throwing when writing fails', () => {
    const storage = createMemoryStorage();
    storage.shouldFailWrites = true;
    expect(saveTheme(storage, 'dark', NOW)).toBe(false);
  });
});

describe('nextTheme', () => {
  it('flips both ways', () => {
    expect(nextTheme('light')).toBe('dark');
    expect(nextTheme('dark')).toBe('light');
  });
});
```

- [ ] **Step 2: Run to verify it fails.** `npx ng test --watch=false --include src/app/theme/theme-preference.spec.ts`. Expected: FAIL (module not found).

- [ ] **Step 3: Implement `theme-preference.ts`** with the signatures above and no Angular imports. Approach: `loadTheme` wraps everything in one `try`/`catch` (reading, `JSON.parse`, shape check with a small `isStoredTheme(value: unknown): value is { theme: Theme; savedAt: string }`); age is `now.getTime() - Date.parse(savedAt)`, expired when greater than `EXPIRY_DAYS * 24 * 60 * 60 * 1000`; the expired branch calls `storage.removeItem` inside its own `try`/`catch`.

- [ ] **Step 4: Run to verify it passes**, then `npm run lint`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/theme/theme-preference.ts src/app/theme/theme-preference.spec.ts
git commit -m "feat(theme): add pure theme preference load, save and flip"
```

### Task 4 [SampleRepoAIDLC_FE]: `ThemeStore`

**Files:**

- Create: `src/app/theme/theme-store.ts`
- Test: `src/app/theme/theme-store.spec.ts`

**Interfaces:**

- Consumes: `Theme`, `loadTheme`, `saveTheme`, `nextTheme` (Task 3); `HABIT_STORAGE` from `../habits/habit-store`; `DOCUMENT` from `@angular/common`.
- Produces: `ThemeStore` (`@Injectable({ providedIn: 'root' })`) with `readonly theme: Signal<Theme>` (the choice, else the device setting) and `toggle(): void`. The constructor sets `data-theme` on `document.documentElement` and saves the choice again only when a choice was loaded. When `window.matchMedia` doesn't exist (jsdom) the device counts as light and no listener is added.

- [ ] **Step 1: Write the failing tests** in `theme-store.spec.ts`:

```ts
import { TestBed } from '@angular/core/testing';
import { HABIT_STORAGE } from '../habits/habit-store';
import { createMemoryStorage, MemoryStorage } from '../habits/testing/memory-storage';
import { loadTheme, saveTheme, THEME_STORAGE_KEY } from './theme-preference';
import { ThemeStore } from './theme-store';

const NOW = new Date(2026, 11, 22, 9, 0);

type Listener = (event: { matches: boolean }) => void;

/** Pretends the device prefers dark (or light); `change` fires the device's change event. */
function stubDevice(dark: boolean): { change: (nextDark: boolean) => void } {
  const listeners: Listener[] = [];
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: () => ({
      matches: dark,
      addEventListener: (_type: string, listener: Listener) => listeners.push(listener),
    }),
  });
  return { change: (nextDark) => listeners.forEach((listener) => listener({ matches: nextDark })) };
}

function createStore(storage: MemoryStorage = createMemoryStorage()): ThemeStore {
  TestBed.configureTestingModule({ providers: [{ provide: HABIT_STORAGE, useValue: storage }] });
  return TestBed.inject(ThemeStore);
}

describe('ThemeStore', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
    Reflect.deleteProperty(window, 'matchMedia');
    document.documentElement.removeAttribute('data-theme');
  });

  it('follows a dark device when nothing is saved, and sets no data-theme', () => {
    stubDevice(true);
    expect(createStore().theme()).toBe('dark');
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
  });

  it('is light when nothing is saved and the browser has no matchMedia', () => {
    expect(createStore().theme()).toBe('light');
  });

  it('uses a saved light choice on a dark device, applies it and refreshes savedAt', () => {
    stubDevice(true);
    const storage = createMemoryStorage();
    saveTheme(storage, 'light', new Date(2026, 0, 1));
    expect(createStore(storage).theme()).toBe('light');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(JSON.parse(storage.getItem(THEME_STORAGE_KEY) ?? '').savedAt).toBe(NOW.toISOString());
  });

  it('flips on toggle, sets data-theme and saves the choice', () => {
    const storage = createMemoryStorage();
    const store = createStore(storage);
    store.toggle();
    expect(store.theme()).toBe('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(loadTheme(storage, NOW)).toBe('dark');
    store.toggle();
    expect(store.theme()).toBe('light');
    expect(loadTheme(storage, NOW)).toBe('light');
  });

  it('still flips when saving fails', () => {
    const storage = createMemoryStorage();
    const store = createStore(storage);
    storage.shouldFailWrites = true;
    store.toggle();
    expect(store.theme()).toBe('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });

  it('follows a device change until a choice is made, then ignores it', () => {
    const device = stubDevice(false);
    const store = createStore();
    expect(store.theme()).toBe('light');
    device.change(true);
    expect(store.theme()).toBe('dark');
    store.toggle();
    expect(store.theme()).toBe('light');
    device.change(true);
    expect(store.theme()).toBe('light');
  });

  it('ignores an unreadable saved choice and follows the device', () => {
    stubDevice(true);
    const storage = createMemoryStorage();
    storage.shouldFailReads = true;
    expect(createStore(storage).theme()).toBe('dark');
  });
});
```

- [ ] **Step 2: Run to verify it fails.** `npx ng test --watch=false --include src/app/theme/theme-store.spec.ts`. Expected: FAIL (module not found).

- [ ] **Step 3: Implement `ThemeStore`.** Fields in this order: `storage = inject(HABIT_STORAGE)`, `root = inject(DOCUMENT).documentElement`, `query = deviceQuery()` (a module function returning `window.matchMedia('(prefers-color-scheme: dark)')` when `typeof window.matchMedia === 'function'`, else `null`), `chosen = signal<Theme | null>(loadTheme(this.storage, new Date()))`, `deviceDark = signal(this.query?.matches ?? false)`, `theme = computed(() => this.chosen() ?? (this.deviceDark() ? 'dark' : 'light'))`. The constructor adds `this.query?.addEventListener('change', (event) => this.deviceDark.set(event.matches))`, then, when `chosen()` is not `null`, calls `root.setAttribute('data-theme', saved)` and `saveTheme(this.storage, saved, new Date())`. `toggle()`: `const next = nextTheme(this.theme()); this.chosen.set(next); this.root.setAttribute('data-theme', next); saveTheme(this.storage, next, new Date());` (the result of `saveTheme` is ignored).

- [ ] **Step 4: Run to verify it passes**, then `npm run lint`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/theme/theme-store.ts src/app/theme/theme-store.spec.ts
git commit -m "feat(theme): add ThemeStore that remembers the light/dark choice"
```

### Task 5 [SampleRepoAIDLC_FE]: `ThemeToggle` header button

**Files:**

- Create: `src/app/theme/theme-toggle.ts`
- Test: `src/app/theme/theme-toggle.spec.ts`

**Interfaces:**

- Consumes: `ThemeStore` (Task 4), `Icon` (Task 2), `HABIT_STORAGE`.
- Produces: `ThemeToggle` (`app-theme-toggle`, `OnPush`, standalone) — a native `<button type="button" aria-label="Dark mode" [attr.aria-pressed]="isDark()" (click)="store.toggle()">`, 44px round. Light: `border border-line text-muted hover:text-accent` with `<app-icon name="sun" class="size-5" />`. Dark: `bg-accent text-on-accent` with `<app-icon name="moon" class="size-5" />`. Classes `grid size-11 place-items-center rounded-full`.

- [ ] **Step 1: Write the failing tests** in `theme-toggle.spec.ts`:

```ts
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HABIT_STORAGE } from '../habits/habit-store';
import { createMemoryStorage, MemoryStorage } from '../habits/testing/memory-storage';
import { loadTheme } from './theme-preference';
import { ThemeToggle } from './theme-toggle';

async function createToggle(): Promise<{
  fixture: ComponentFixture<ThemeToggle>;
  storage: MemoryStorage;
}> {
  const storage = createMemoryStorage();
  TestBed.configureTestingModule({ providers: [{ provide: HABIT_STORAGE, useValue: storage }] });
  const fixture = TestBed.createComponent(ThemeToggle);
  await fixture.whenStable();
  return { fixture, storage };
}

function button(fixture: ComponentFixture<ThemeToggle>): HTMLButtonElement {
  return (fixture.nativeElement as HTMLElement).querySelector('button') as HTMLButtonElement;
}

function icon(fixture: ComponentFixture<ThemeToggle>): string | null | undefined {
  return (fixture.nativeElement as HTMLElement).querySelector('app-icon')?.getAttribute('name');
}

describe('ThemeToggle', () => {
  afterEach(() => document.documentElement.removeAttribute('data-theme'));

  it('is a native button named "Dark mode", not pressed with a sun in light mode', async () => {
    const { fixture } = await createToggle();
    expect(button(fixture).type).toBe('button');
    expect(button(fixture).getAttribute('aria-label')).toBe('Dark mode');
    expect(button(fixture).getAttribute('aria-pressed')).toBe('false');
    expect(icon(fixture)).toBe('sun');
  });

  it('flips to pressed with a moon and a filled button, and saves the choice', async () => {
    const { fixture, storage } = await createToggle();
    button(fixture).click();
    await fixture.whenStable();
    expect(button(fixture).getAttribute('aria-pressed')).toBe('true');
    expect(icon(fixture)).toBe('moon');
    expect(button(fixture).classList).toContain('bg-accent');
    expect(loadTheme(storage, new Date())).toBe('dark');
    button(fixture).click();
    await fixture.whenStable();
    expect(button(fixture).getAttribute('aria-pressed')).toBe('false');
    expect(icon(fixture)).toBe('sun');
    expect(button(fixture).classList).not.toContain('bg-accent');
  });
});
```

- [ ] **Step 2: Run to verify it fails.** `npx ng test --watch=false --include src/app/theme/theme-toggle.spec.ts`. Expected: FAIL (module not found).

- [ ] **Step 3: Implement `ThemeToggle`** as specified: `protected readonly store = inject(ThemeStore)`, `protected readonly isDark = computed(() => this.store.theme() === 'dark')`, template with an `@if (isDark()) { moon } @else { sun }` inside the button, and `[class]` choosing the light or dark class string (static classes `grid size-11 place-items-center rounded-full` stay on the element).

- [ ] **Step 4: Run to verify it passes**, then `npm run lint`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/theme/theme-toggle.ts src/app/theme/theme-toggle.spec.ts
git commit -m "feat(theme): add the header light/dark toggle button"
```

### Task 6 [SampleRepoAIDLC_FE]: App shell header

**Files:**

- Modify: `src/app/app.ts`, `src/app/app.spec.ts`

**Interfaces:**

- Consumes: `ThemeToggle` (Task 5), `Icon` (Task 2), tokens (Task 1).
- Produces: the header every page sits under: logo icon + `Habit Tracker`, `<nav aria-label="Main">` with the two pill links, and `<app-theme-toggle />`.

- [ ] **Step 1: Update `app.spec.ts` first.** Add `afterEach(() => document.documentElement.removeAttribute('data-theme'));` inside `describe('App', …)`. In `marks the current page in the nav`, replace the two `underline` assertions with the new active-pill assertions: `expect(links[0].classList).toContain('bg-accent');` and `expect(links[1].classList).not.toContain('bg-accent');` (first block), and `expect(calendarLinks[1].classList).toContain('bg-accent');` (second block); drop the `underline` lines. Add two tests:

```ts
it('shows the app name and the light/dark button on both pages (AC1)', async () => {
  for (const path of ['/', '/calendar']) {
    TestBed.resetTestingModule();
    const compiled = (await createApp(path)).nativeElement as HTMLElement;
    expect(compiled.querySelector('header')?.textContent).toContain('Habit Tracker');
    expect(compiled.querySelector('header button[aria-label="Dark mode"]')).not.toBeNull();
    expect(compiled.querySelectorAll('h1')).toHaveLength(1);
  }
});

it('keeps the header in name, nav, switch order for the keyboard', async () => {
  const header = (await createApp('/')).nativeElement.querySelector('header') as HTMLElement;
  const order = Array.from(header.querySelectorAll('span, nav, app-theme-toggle')).map(
    (element) => element.tagName.toLowerCase(),
  );
  expect(order.indexOf('nav')).toBeGreaterThan(order.indexOf('span'));
  expect(order.indexOf('app-theme-toggle')).toBeGreaterThan(order.indexOf('nav'));
});
```

- [ ] **Step 2: Run to verify the new and changed tests fail.** `npx ng test --watch=false --include src/app/app.spec.ts`. Expected: FAIL (no header, no `bg-accent`).

- [ ] **Step 3: Replace the `App` template** (add `Icon` and `ThemeToggle` to `imports`):

```ts
template: `
  <header
    class="mx-auto flex max-w-xl flex-wrap items-center gap-x-3 gap-y-2 px-4 pt-6 sm:px-6"
  >
    <span class="flex w-full items-center gap-2 text-lg font-extrabold sm:w-auto">
      <app-icon name="logo" class="size-7 text-accent" />
      Habit Tracker
    </span>
    <nav aria-label="Main" class="flex gap-2 text-muted sm:ml-auto">
      <a
        routerLink="/"
        [routerLinkActiveOptions]="{ exact: true }"
        routerLinkActive="bg-accent text-on-accent font-bold"
        ariaCurrentWhenActive="page"
        class="rounded-full px-4 py-2 font-medium"
        >Habits</a
      >
      <a
        routerLink="/calendar"
        routerLinkActive="bg-accent text-on-accent font-bold"
        ariaCurrentWhenActive="page"
        class="rounded-full px-4 py-2 font-medium"
        >Calendar</a
      >
    </nav>
    <app-theme-toggle class="ml-auto sm:ml-0" />
  </header>
  <router-outlet />
`,
```

The nav carries `text-muted`; the active link's own `text-on-accent` wins over the inherited colour, so no two colour utilities compete on one element. No `order-*` utility is used.

- [ ] **Step 4: Run to verify it passes.** Same command, then `npm test` (the pages are unchanged, so every other test still passes) and `npm run lint`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/app.ts src/app/app.spec.ts
git commit -m "feat(shell): add the app header with pill nav and light/dark switch"
```

### Task 7 [SampleRepoAIDLC_FE]: Pure today's-progress functions

**Files:**

- Create: `src/app/habits/today-progress.ts`
- Test: `src/app/habits/today-progress.spec.ts`

**Interfaces:**

- Consumes: `Habit` from `./habit`.
- Produces: `countDoneToday(habits: readonly Habit[], today: string): number` (habits whose `completedDates` include `today`); `describeProgress(done: number, total: number): string` (`"<done> of <total> done"`); `isAllDone(done: number, total: number): boolean` (`total > 0 && done >= total`).

- [ ] **Step 1: Write the failing tests** in `today-progress.spec.ts`:

```ts
import { Habit } from './habit';
import { EMPTY_STREAK } from './streak';
import { countDoneToday, describeProgress, isAllDone } from './today-progress';

const TODAY = '2026-12-22';

function habit(name: string, completedDates: string[]): Habit {
  return { id: name, name, createdAt: '2026-12-01T08:00:00.000Z', completedDates, streak: EMPTY_STREAK };
}

describe('countDoneToday', () => {
  it('counts none, some, and ignores habits done only on other days', () => {
    expect(countDoneToday([], TODAY)).toBe(0);
    const habits = [habit('A', [TODAY]), habit('B', ['2026-12-21']), habit('C', [TODAY, '2026-12-20'])];
    expect(countDoneToday(habits, TODAY)).toBe(2);
    expect(countDoneToday([habit('A', []), habit('B', [])], TODAY)).toBe(0);
  });
});

describe('describeProgress', () => {
  it.each([
    [2, 3, '2 of 3 done'],
    [0, 1, '0 of 1 done'],
    [3, 3, '3 of 3 done'],
  ])('words %i of %i as "%s"', (done, total, expected) => {
    expect(describeProgress(done, total)).toBe(expected);
  });
});

describe('isAllDone', () => {
  it.each([
    [3, 3, true],
    [2, 3, false],
    [0, 0, false],
  ])('%i of %i is %s', (done, total, expected) => {
    expect(isAllDone(done, total)).toBe(expected);
  });
});
```

- [ ] **Step 2: Run to verify it fails.** `npx ng test --watch=false --include src/app/habits/today-progress.spec.ts`. Expected: FAIL (module not found).

- [ ] **Step 3: Implement the three functions** with the signatures above (no Angular imports).

- [ ] **Step 4: Run to verify it passes**, then `npm run lint`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/habits/today-progress.ts src/app/habits/today-progress.spec.ts
git commit -m "feat(habits): add pure today's-progress count and wording"
```

### Task 8 [SampleRepoAIDLC_FE]: `TodayProgressCard`

**Files:**

- Create: `src/app/habits/today-progress-card.ts`
- Test: `src/app/habits/today-progress-card.spec.ts`

**Interfaces:**

- Consumes: `HabitStore.habits()`/`today()`, Task 7 functions, `Card`, `Icon`, `ProgressBar`.
- Produces: `TodayProgressCard` (`app-today-progress-card`, `OnPush`, no inputs). `done = computed(() => countDoneToday(store.habits(), store.today()))`, `total = computed(() => store.habits().length)`. Template: inside an `app-card`, a column holding an `h2` `Today` (small, bold, `text-muted`), `<p aria-live="polite" class="text-xl font-extrabold">{{ describeProgress(done(), total()) }}</p>`, `<app-progress-bar [value]="done()" [max]="total()" [label]="done() + ' of ' + total() + ' habits done today'" />`, and, only when `isAllDone(done(), total())`, `<p class="flex items-center gap-2 font-bold text-accent motion-safe:animate-bounce-once"><app-icon name="sparkles" class="size-5" />All done for today!</p>`.

- [ ] **Step 1: Write the failing tests** in `today-progress-card.spec.ts`:

```ts
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Habit } from './habit';
import { HABIT_STORAGE, HabitStore } from './habit-store';
import { saveHabits } from './habit-storage';
import { EMPTY_STREAK } from './streak';
import { createMemoryStorage } from './testing/memory-storage';
import { TodayProgressCard } from './today-progress-card';

const TODAY = '2026-12-22';

function habit(name: string, done: boolean): Habit {
  return {
    id: name,
    name,
    createdAt: new Date().toISOString(),
    completedDates: done ? [TODAY] : [],
    streak: EMPTY_STREAK,
  };
}

async function createCard(habits: Habit[]): Promise<ComponentFixture<TodayProgressCard>> {
  const storage = createMemoryStorage();
  saveHabits(storage, habits, new Date());
  TestBed.configureTestingModule({ providers: [{ provide: HABIT_STORAGE, useValue: storage }] });
  const fixture = TestBed.createComponent(TodayProgressCard);
  await fixture.whenStable();
  return fixture;
}

function root(fixture: ComponentFixture<TodayProgressCard>): HTMLElement {
  return fixture.nativeElement as HTMLElement;
}

describe('TodayProgressCard', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 22, 9, 0));
  });
  afterEach(() => vi.useRealTimers());

  it('shows "1 of 3 done" in a polite live region and a matching progress bar (AC3)', async () => {
    const fixture = await createCard([habit('A', true), habit('B', false), habit('C', false)]);
    expect(root(fixture).querySelector('[aria-live="polite"]')?.textContent?.trim()).toBe(
      '1 of 3 done',
    );
    const bar = root(fixture).querySelector('[role="progressbar"]');
    expect(bar?.getAttribute('aria-valuenow')).toBe('1');
    expect(bar?.getAttribute('aria-valuemax')).toBe('3');
    expect(root(fixture).textContent).toContain('Today');
  });

  it('updates to "2 of 3 done" when another habit is ticked (AC3)', async () => {
    const fixture = await createCard([habit('A', true), habit('B', false), habit('C', false)]);
    TestBed.inject(HabitStore).setDoneToday('B', true);
    await fixture.whenStable();
    expect(root(fixture).querySelector('[aria-live="polite"]')?.textContent?.trim()).toBe(
      '2 of 3 done',
    );
    expect(root(fixture).querySelector('[role="progressbar"]')?.getAttribute('aria-valuenow')).toBe(
      '2',
    );
    expect(root(fixture).textContent).not.toContain('All done for today!');
  });

  it('shows the celebration only when every habit is done', async () => {
    const fixture = await createCard([habit('A', true), habit('B', false)]);
    expect(root(fixture).textContent).not.toContain('All done for today!');
    TestBed.inject(HabitStore).setDoneToday('B', true);
    await fixture.whenStable();
    expect(root(fixture).textContent).toContain('All done for today!');
  });
});
```

- [ ] **Step 2: Run to verify it fails.** `npx ng test --watch=false --include src/app/habits/today-progress-card.spec.ts`. Expected: FAIL (module not found).

- [ ] **Step 3: Implement `TodayProgressCard`** as specified (standalone, `OnPush`, `imports: [Card, Icon, ProgressBar]`; `inject(HabitStore)` as `protected readonly store`; expose `describeProgress`/`isAllDone` through small protected methods or computed values — never logic in the template beyond calls to these pure functions).

- [ ] **Step 4: Run to verify it passes**, then `npm run lint`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/habits/today-progress-card.ts src/app/habits/today-progress-card.spec.ts
git commit -m "feat(habits): add the Today progress card with all-done celebration"
```

### Task 9 [SampleRepoAIDLC_FE]: Restyled `HabitRow` (card, big tick, streak badge, bin button)

**Files:**

- Modify: `src/app/habits/habit-row.ts`, `src/app/habits/habit-row.html`, `src/app/habits/habit-row.spec.ts`

**Interfaces:**

- Consumes: `Icon` (Task 2), tokens (Task 1).
- Produces: the same `HabitRow` API as today (`habit`, `isDone` inputs; `doneChange`, `deleteConfirmed` outputs; confirm logic, focus moves and aria-labels unchanged), plus `protected readonly justTicked = signal(false)`. Markup hooks used by tests: `data-testid="habit-card"` on the card, `data-testid="streak-badge"` on the badge, `data-testid="longest-streak"` on the Longest line.

- [ ] **Step 1: Update `habit-row.spec.ts` first.**
  - Replace the `button(fixture, label)` helper's use for Delete: add `function deleteButton(fixture: ComponentFixture<HabitRow>): HTMLButtonElement | null { return fixture.nativeElement.querySelector('button[aria-label="Delete Drink water"]'); }` and keep `button(fixture, label)` for `Yes`/`No`.
  - In the tests that used `button(fixture, 'Delete')` (`shows the name and a Delete button`, `asks for confirmation`, `moves focus to No`, `emits deleteConfirmed once on Yes`, `on No hides the prompt…`) use `deleteButton(fixture)` instead (`toBeDefined()` becomes `not.toBeNull()`, `toBeUndefined()` becomes `toBeNull()`); rename the first of them to `shows the name and a bin button labelled Delete <name>, with no prompt`.
  - Replace `greys the name with a line through it only when done` with a done-state test that checks the muted colour class and the card and chip:

```ts
it('shows a done card with a Done chip, a struck-through muted name and a tick (AC3)', async () => {
  const notDone = await createRow();
  expect(nameElement(notDone).classList.contains('line-through')).toBe(false);
  expect(notDone.nativeElement.textContent).not.toContain('Done');
  expect(card(notDone).classList).toContain('bg-card');

  const done = await createRow(HABIT, true);
  expect(nameElement(done).classList.contains('line-through')).toBe(true);
  expect(nameElement(done).classList.contains('text-muted')).toBe(true);
  expect(done.nativeElement.textContent).toContain('Done');
  expect(card(done).classList).toContain('bg-accent-soft');
  // the tick overlay is always there; a done row also has the check icon inside its Done chip
  expect(notDone.nativeElement.querySelectorAll('app-icon[name="check"]')).toHaveLength(1);
  expect(done.nativeElement.querySelectorAll('app-icon[name="check"]')).toHaveLength(2);
});
```

  with `function card(fixture: ComponentFixture<HabitRow>): HTMLElement { return fixture.nativeElement.querySelector('[data-testid="habit-card"]'); }`.
  - Replace the whole `describe('streak line', …)` block with `describe('streak badge', …)`:

```ts
describe('streak badge', () => {
  function badge(fixture: ComponentFixture<HabitRow>): string {
    const element = fixture.nativeElement.querySelector('[data-testid="streak-badge"]');
    return element.textContent.replace(/\s+/g, ' ').trim();
  }

  function longest(fixture: ComponentFixture<HabitRow>): string {
    return fixture.nativeElement
      .querySelector('[data-testid="longest-streak"]')
      .textContent.replace(/\s+/g, ' ')
      .trim();
  }

  function withStreak(current: number, longestRun: number): Habit {
    const streak: HabitStreak = { current, longest: longestRun, lastDate: null, beforeLast: null };
    return { ...HABIT, streak };
  }

  it('shows the current streak in a badge and the longest streak under it (AC2)', async () => {
    const fixture = await createRow(withStreak(3, 5));
    expect(badge(fixture)).toBe('Current streak: 3 days');
    expect(longest(fixture)).toBe('Longest: 5 days');
    expect(
      fixture.nativeElement.querySelector('[data-testid="streak-badge"] .sr-only').textContent.trim(),
    ).toBe('Current streak:');
  });

  it.each([
    [1, 1, 'Current streak: 1 day', 'Longest: 1 day'],
    [0, 0, 'Current streak: 0 days', 'Longest: 0 days'],
    [1, 2, 'Current streak: 1 day', 'Longest: 2 days'],
  ])('words %i and %i as "%s" and "%s"', async (current, longestRun, expectedBadge, expectedLongest) => {
    const fixture = await createRow(withStreak(current, longestRun));
    expect(badge(fixture)).toBe(expectedBadge);
    expect(longest(fixture)).toBe(expectedLongest);
  });

  it('greys the flame at 0 and colours it above 0, with no live region', async () => {
    const zero = await createRow(withStreak(0, 4));
    expect(zero.nativeElement.querySelector('[data-testid="streak-badge"] app-icon').classList).toContain('text-muted');
    const some = await createRow(withStreak(2, 4));
    expect(some.nativeElement.querySelector('[data-testid="streak-badge"] app-icon').classList).toContain('text-streak');
    expect(some.nativeElement.querySelector('[aria-live]')).toBeNull();
  });

  it('does not strike through the badge when the habit is done', async () => {
    const fixture = await createRow(withStreak(3, 5), true);
    expect(fixture.nativeElement.querySelector('[data-testid="streak-badge"]').classList.contains('line-through')).toBe(false);
  });
});
```

  - Add the pop and HTML-name tests:

```ts
describe('tick animation', () => {
  it('pops only after being ticked in this visit, and stops when unticked', async () => {
    const fixture = await createRow();
    expect(checkbox(fixture).classList).not.toContain('motion-safe:animate-pop');
    checkbox(fixture).click();
    fixture.componentRef.setInput('isDone', true);
    await fixture.whenStable();
    expect(checkbox(fixture).classList).toContain('motion-safe:animate-pop');
    checkbox(fixture).click();
    fixture.componentRef.setInput('isDone', false);
    await fixture.whenStable();
    expect(checkbox(fixture).classList).not.toContain('motion-safe:animate-pop');
  });

  it('does not pop a habit that is already done when the row is created', async () => {
    expect(checkbox(await createRow(HABIT, true)).classList).not.toContain('motion-safe:animate-pop');
  });
});

it('shows a name containing HTML as plain text in the label, the button label and the confirm', async () => {
  const fixture = await createRow({ ...HABIT, name: '<b>bold</b>' });
  expect(fixture.nativeElement.querySelector('button[aria-label="Delete <b>bold</b>"]')).not.toBeNull();
  fixture.nativeElement.querySelector('button[aria-label="Delete <b>bold</b>"]').click();
  await fixture.whenStable();
  expect(fixture.nativeElement.textContent).toContain('Delete "<b>bold</b>"?');
  expect(fixture.nativeElement.querySelector('b')).toBeNull();
});
```

  Keep the existing `shows a name containing HTML as plain text` test as it is. Because the checkbox change is a native click on `checkbox(fixture)`, the test's `setInput('isDone', …)` stands in for the parent page applying the new value.

- [ ] **Step 2: Run to verify the changed tests fail.** `npx ng test --watch=false --include src/app/habits/habit-row.spec.ts`. Expected: FAIL (old markup).

- [ ] **Step 3: Implement.** In `habit-row.ts`: add `Icon` to `imports`; add `protected readonly justTicked = signal(false)`; add `protected onToggle(checked: boolean): void { this.justTicked.set(checked); this.doneChange.emit(checked); }`; replace `streakText` with `protected readonly currentText = computed(() => formatDays(this.habit().streak.current))` and `protected readonly longestText = computed(() => formatDays(this.habit().streak.longest))`; keep `formatDays`, `startDelete`, `confirmDelete`, `cancelDelete` and the view queries as they are. Replace `habit-row.html` with:

```html
<div
  data-testid="habit-card"
  class="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border p-4"
  [class]="isDone() ? 'border-accent bg-accent-soft' : 'border-line bg-card'"
>
  <div class="relative grid size-11 shrink-0 place-items-center">
    <input
      #doneBox
      type="checkbox"
      class="peer size-11 appearance-none rounded-xl border-2 border-accent bg-card checked:bg-accent"
      [class]="justTicked() && isDone() ? 'motion-safe:animate-pop' : ''"
      [checked]="isDone()"
      [attr.aria-label]="'Done today: ' + habit().name"
      (change)="onToggle(doneBox.checked)"
    />
    <app-icon
      name="check"
      class="pointer-events-none absolute inset-0 m-auto size-6 text-on-accent opacity-0 peer-checked:opacity-100"
    />
  </div>
  <div class="min-w-0 flex-1">
    <div class="flex flex-wrap items-center gap-2">
      <span class="break-words font-bold" [class]="isDone() ? 'line-through text-muted' : ''">{{
        habit().name
      }}</span>
      @if (isDone()) {
        <span
          class="inline-flex items-center gap-1 rounded-full bg-card px-2 py-0.5 text-xs font-bold text-accent"
        >
          <app-icon name="check" class="size-3.5" />
          Done
        </span>
      }
    </div>
    <div class="mt-1 flex flex-wrap items-center gap-2">
      <span
        data-testid="streak-badge"
        class="inline-flex items-center gap-1 rounded-full bg-streak-soft px-2.5 py-1 text-sm font-bold text-streak-ink"
      >
        <app-icon
          name="flame"
          class="size-4"
          [class]="habit().streak.current > 0 ? 'text-streak' : 'text-muted'"
        />
        <span class="sr-only">Current streak: </span>{{ currentText() }}
      </span>
      <p data-testid="longest-streak" class="text-sm text-muted">Longest: {{ longestText() }}</p>
    </div>
  </div>
  @if (isConfirming()) {
    <span class="flex w-full flex-wrap items-center gap-2 sm:w-auto">
      <span>Delete "{{ habit().name }}"?</span>
      <button
        type="button"
        class="rounded-full bg-danger px-4 py-2 font-bold text-on-danger"
        (click)="confirmDelete()"
      >
        Yes
      </button>
      <button
        #noButton
        type="button"
        class="rounded-full border border-line px-4 py-2 font-medium"
        (click)="cancelDelete()"
      >
        No
      </button>
    </span>
  } @else {
    <button
      #deleteButton
      type="button"
      class="grid size-11 place-items-center rounded-full text-muted hover:text-danger"
      [attr.aria-label]="'Delete ' + habit().name"
      (click)="startDelete()"
    >
      <app-icon name="trash" class="size-5" />
    </button>
  }
</div>
```

  The checkbox is the only element that carries `data-testid`-free behaviour tests; the name stays the only `<span>` whose text is exactly the habit name.

- [ ] **Step 4: Run to verify it passes.** Same command. Then `npm run lint`. Expected: PASS (`habits-page.spec.ts` still fails until Task 10; do not run the full suite as a gate here).

- [ ] **Step 5: Commit**

```bash
git add src/app/habits/habit-row.ts src/app/habits/habit-row.html src/app/habits/habit-row.spec.ts
git commit -m "feat(habits): restyle habit rows as cards with a big tick and streak badge"
```

### Task 10 [SampleRepoAIDLC_FE]: Habits page — progress card, add form card, empty state

**Files:**

- Modify: `src/app/habits/habits-page.ts`, `src/app/habits/habits-page.html`, `src/app/habits/add-habit-form.html`, `src/app/habits/habits-page.spec.ts`

**Interfaces:**

- Consumes: `TodayProgressCard` (Task 8), `HabitRow` (Task 9), `Card`, `Icon`.
- Produces: the restyled page. `AddHabitForm`'s class, ids, label text, behaviour and `focus()` are unchanged (its spec needs no change).

- [ ] **Step 1: Update `habits-page.spec.ts` first.**
  - Change `rowButton` so Delete is found by its label (Yes and No still match by text). Add this inside it, right after `row` is found and before the text search:

```ts
if (label === 'Delete') {
  return row.querySelector<HTMLButtonElement>(`button[aria-label="Delete ${habitName}"]`)!;
}
```

  - Replace the empty-state test with:

```ts
it('shows the friendly empty state and no list or progress card when there are no habits (AC5)', async () => {
  const { fixture } = await createPage([]);
  const text = fixture.nativeElement.textContent;
  expect(text).toContain('No habits yet');
  expect(text).toContain('Add your first habit above to get started.');
  expect(fixture.nativeElement.querySelector('ul')).toBeNull();
  expect(fixture.nativeElement.querySelector('app-today-progress-card')).toBeNull();
});

it('shows the Today progress card when there are habits (AC3)', async () => {
  const { fixture } = await createPage(['Drink water', 'Read']);
  const card = fixture.nativeElement.querySelector('app-today-progress-card');
  expect(card).not.toBeNull();
  expect(card.textContent).toContain('0 of 2 done');
});
```

  - In `showing streaks`, make `rowText` squash whitespace (`.textContent!.replace(/\s+/g, ' ')`) and replace the three assertions pairs with: `expect(rowText(fixture, 'Drink water')).toContain('Current streak: 2 days');` and `toContain('Longest: 2 days')`; after the tick `'Current streak: 3 days'` and `'Longest: 3 days'`; for Read `'Current streak: 0 days'` and `'Longest: 0 days'`; after unticking `'Current streak: 2 days'` again. Keep every behaviour test (add, tick, untick, delete, refocus, save-failed) exactly as it is.
  - In `checking off habits`, add one test:

```ts
it('moves the progress count when a habit is ticked (AC3)', async () => {
  const { fixture } = await createPage(['Drink water', 'Read']);
  const card = (): string => fixture.nativeElement.querySelector('app-today-progress-card').textContent;
  expect(card()).toContain('0 of 2 done');
  rowCheckbox(fixture, 'Drink water').click();
  await fixture.whenStable();
  expect(card()).toContain('1 of 2 done');
});
```

- [ ] **Step 2: Run to verify it fails.** `npx ng test --watch=false --include "src/app/habits/habits-page.spec.ts"`. Expected: FAIL.

- [ ] **Step 3: Implement.** In `habits-page.ts` add `Card`, `Icon` and `TodayProgressCard` to `imports`. Replace `habits-page.html`:

```html
<main class="mx-auto flex max-w-xl flex-col gap-4 px-4 py-6 sm:px-6">
  <h1 class="text-2xl font-extrabold">Habits</h1>
  <p class="text-muted">Today: {{ todayDate() | date: 'fullDate' }}</p>
  @if (store.habits().length > 0) {
    <app-today-progress-card />
  }
  <app-card>
    <app-add-habit-form />
  </app-card>
  @if (store.saveFailed()) {
    <p role="alert" class="rounded-xl border border-danger bg-danger-soft p-3 text-danger">
      Couldn't save your habits in this browser — changes will be lost on reload.
    </p>
  }
  @if (store.habits().length === 0) {
    <app-card>
      <div class="flex flex-col items-center gap-2 py-4 text-center">
        <app-icon name="sprout" class="size-10 text-accent" />
        <h2 class="text-xl font-bold">No habits yet</h2>
        <p class="flex items-center gap-1 text-muted">
          <app-icon name="arrow-up" class="size-4" />
          Add your first habit above to get started.
        </p>
      </div>
    </app-card>
  } @else {
    <ul class="flex flex-col gap-3">
      @for (habit of store.habits(); track habit.id) {
        <li>
          <app-habit-row
            [habit]="habit"
            [isDone]="store.isDoneToday(habit)"
            (doneChange)="store.setDoneToday(habit.id, $event)"
            (deleteConfirmed)="onDeleteConfirmed(habit.id)"
          />
        </li>
      }
    </ul>
  }
</main>
```

  Replace `add-habit-form.html` with the same structure and behaviour, restyled: label `class="font-bold"`; input `class="min-w-0 flex-1 rounded-xl border border-line bg-card px-3 py-2 text-ink"`; the submit button `class="inline-flex items-center gap-1 rounded-full bg-accent px-4 py-2 font-bold text-on-accent"` holding `<app-icon name="plus" class="size-4" />` then `Add` (add `Icon` to `AddHabitForm`'s `imports`); the error line `<p aria-live="polite" class="min-h-6 text-danger">`. The `#nameInput`, `id="habit-name"`, `(input)`, `(submit)` wiring stays exactly as it is.

- [ ] **Step 4: Run to verify it passes.** `npx ng test --watch=false --include "src/app/habits/**/*.spec.ts"`, then `npm run lint` and `npx prettier --check src`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/habits
git commit -m "feat(habits): restyle the Habits page with progress card, form card and empty state"
```

### Task 11 [SampleRepoAIDLC_FE]: `buildMonthLabels`

**Files:**

- Modify: `src/app/heatmap/heatmap-grid.ts`
- Test: `src/app/heatmap/heatmap-grid.spec.ts`

**Interfaces:**

- Consumes: the rows from `buildHeatmapRows` (`(string | null)[][]`, 7 rows × N week columns).
- Produces: `interface MonthLabel { text: string; span: number }` and `buildMonthLabels(rows: (string | null)[][]): MonthLabel[]`. A column starts a group when one of its non-null keys ends in `-01` (that month); column 0 always starts one (its `-01` key's month if it has one, else the month of its first non-null key). A group runs to the next start; `span` is its column count; `text` is the month's short English name from a constant `['Jan', …, 'Dec']` indexed by the key's month digits (no `Date`, no locale); the first group's `text` is `''` when its `span` is under 2. Spans add up to the column count.

- [ ] **Step 1: Write the failing tests.** Import `buildMonthLabels` and `buildHeatmapRows` (already imported there) in `heatmap-grid.spec.ts` and append:

```ts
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
```

- [ ] **Step 2: Run to verify it fails.** `npx ng test --watch=false --include src/app/heatmap/heatmap-grid.spec.ts`. Expected: FAIL (`buildMonthLabels` is not exported).

- [ ] **Step 3: Implement `buildMonthLabels`** in `heatmap-grid.ts` (no new imports). Approach: for each column collect its non-null keys; if a key ends in `-01` record `{ column, month }` from `Number(key.slice(5, 7)) - 1`, else if the column is 0 record its first key's month; then build the labels from consecutive starts (`span = nextStart - start`, last group runs to the column count) and blank the first label's text when its span is under 2.

- [ ] **Step 4: Run to verify it passes**, then `npm run lint`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/heatmap/heatmap-grid.ts src/app/heatmap/heatmap-grid.spec.ts
git commit -m "feat(heatmap): add month labels for the calendar grid"
```

### Task 12 [SampleRepoAIDLC_FE]: Calendar summary (`summarizeHeatmap` and sentences)

**Files:**

- Create: `src/app/heatmap/heatmap-summary.ts`
- Modify: `src/app/heatmap/heatmap-labels.ts`
- Test: `src/app/heatmap/heatmap-summary.spec.ts`, `src/app/heatmap/heatmap-labels.spec.ts`

**Interfaces:**

- Consumes: `countDoneOn` from `./heatmap-grid`, `Habit`.
- Produces: `interface BestDay { date: string; done: number }`, `interface HeatmapSummary { activeDays: number; bestDay: BestDay | null }`, `summarizeHeatmap(days: readonly string[], habits: readonly Habit[]): HeatmapSummary` (`activeDays` = days with `countDoneOn(day, habits) > 0`; `bestDay` = highest count, the latest day on a tie — `days` is oldest first — or `null`). In `heatmap-labels.ts`: `describeActiveDays(activeDays: number, totalDays: number): string` → `Days with a habit done: <n> of <total>`; `describeDaysDone(daysDone: number, totalDays: number): string` → `Days done: <n> of <total>`; `describeBestDay(day: string, done: number, total: number): string` → `Best day: <day> (<done> of <total>)`; `NO_DAYS_DONE_TEXT = 'No habits done in the last 12 weeks yet.'`.

- [ ] **Step 1: Write the failing tests.**

`heatmap-summary.spec.ts`:

```ts
import { Habit } from '../habits/habit';
import { EMPTY_STREAK } from '../habits/streak';
import { buildHeatmapDays } from './heatmap-grid';
import { summarizeHeatmap } from './heatmap-summary';

const DAYS = buildHeatmapDays('2026-12-22');

function habit(name: string, completedDates: string[]): Habit {
  return { id: name, name, createdAt: '2026-12-01T08:00:00.000Z', completedDates, streak: EMPTY_STREAK };
}

describe('summarizeHeatmap', () => {
  it('has no active days and no best day without habits or completions', () => {
    expect(summarizeHeatmap(DAYS, [])).toEqual({ activeDays: 0, bestDay: null });
    expect(summarizeHeatmap(DAYS, [habit('Read', [])])).toEqual({ activeDays: 0, bestDay: null });
  });

  it('counts the days with any completion', () => {
    const habits = [habit('Read', ['2026-12-20', '2026-12-18']), habit('Run', ['2026-12-20', '2026-12-16'])];
    expect(summarizeHeatmap(DAYS, habits).activeDays).toBe(3);
  });

  it('picks the day with the most habits done', () => {
    const habits = [habit('Read', ['2026-12-20', '2026-12-18']), habit('Run', ['2026-12-20'])];
    expect(summarizeHeatmap(DAYS, habits).bestDay).toEqual({ date: '2026-12-20', done: 2 });
  });

  it('picks the latest day on a tie', () => {
    const habits = [habit('Read', ['2026-12-10', '2026-12-18']), habit('Run', ['2026-12-10', '2026-12-18'])];
    expect(summarizeHeatmap(DAYS, habits).bestDay).toEqual({ date: '2026-12-18', done: 2 });
  });

  it('ignores completions outside the window', () => {
    const habits = [habit('Read', ['2026-09-29', '2027-01-05'])];
    expect(summarizeHeatmap(DAYS, habits)).toEqual({ activeDays: 0, bestDay: null });
  });

  it('works for one picked habit', () => {
    const read = habit('Read', ['2026-12-20', '2026-12-19', '2026-12-18']);
    expect(summarizeHeatmap(DAYS, [read]).activeDays).toBe(3);
    expect(summarizeHeatmap(DAYS, [read]).bestDay).toEqual({ date: '2026-12-20', done: 1 });
  });
});
```

Add to `heatmap-labels.spec.ts` (import the new names):

```ts
describe('summary sentences', () => {
  it('words the three sentences and the none-yet line', () => {
    expect(describeActiveDays(23, 84)).toBe('Days with a habit done: 23 of 84');
    expect(describeDaysDone(12, 84)).toBe('Days done: 12 of 84');
    expect(describeBestDay('Tue, Dec 8', 4, 4)).toBe('Best day: Tue, Dec 8 (4 of 4)');
    expect(NO_DAYS_DONE_TEXT).toBe('No habits done in the last 12 weeks yet.');
  });
});
```

- [ ] **Step 2: Run to verify they fail.** `npx ng test --watch=false --include "src/app/heatmap/heatmap-{summary,labels}.spec.ts"`. Expected: FAIL.

- [ ] **Step 3: Implement.** `heatmap-summary.ts`: loop over `days` once; because `days` is oldest first, replace the best day when `done >= best.done` so the latest tied day wins. Add the three describe functions and `NO_DAYS_DONE_TEXT` to `heatmap-labels.ts`.

- [ ] **Step 4: Run to verify it passes**, then `npm run lint`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/heatmap/heatmap-summary.ts src/app/heatmap/heatmap-summary.spec.ts src/app/heatmap/heatmap-labels.ts src/app/heatmap/heatmap-labels.spec.ts
git commit -m "feat(heatmap): add the calendar summary calculation and sentences"
```

### Task 13 [SampleRepoAIDLC_FE]: Calendar page — card, month labels, summary, theme shades, empty state

**Files:**

- Modify: `src/app/heatmap/heatmap-page.ts`, `src/app/heatmap/heatmap-page.html`, `src/app/heatmap/heatmap-page.spec.ts`

**Interfaces:**

- Consumes: `buildMonthLabels`, `buildHeatmapDays` (Tasks 11 and existing), `summarizeHeatmap`, the label functions (Task 12), `Card`, `Icon`.
- Produces: the restyled page. Everything else (rows, cell labels, details line text, keyboard handling, picker behaviour) is unchanged. New hooks: `id="heatmap-details"` on the details `<p>`, `id="heatmap-summary"` on the summary container.

- [ ] **Step 1: Update `heatmap-page.spec.ts` first.**
  - `detailsLine` becomes `root(fixture).querySelector('#heatmap-details')?.textContent?.trim() ?? ''`, and in `details line › shows a habit name containing HTML as plain text` replace `root(fixture).querySelector('table + p')` with `root(fixture).querySelector('#heatmap-details')`.
  - In the first test, the weekday labels and the row-cell counts now exclude the month-label header: use `root(fixture).querySelectorAll('tbody tr')` and `texts(root(fixture).querySelectorAll('tbody th'))`.
  - Replace `shows an empty state with a link to Habits when there are no habits` with:

```ts
it('shows a friendly empty state with a link and a button to Habits (AC5)', async () => {
  const { fixture } = await createPage([]);
  const text = root(fixture).textContent ?? '';
  expect(text).toContain('Nothing to show yet');
  expect(text).toContain('Add a habit on the Habits page to see your calendar.');
  const links = Array.from(root(fixture).querySelectorAll('a'));
  expect(links.map((link) => link.textContent?.trim())).toEqual(['Habits page', 'Go to Habits']);
  expect(links.every((link) => link.getAttribute('href') === '/')).toBe(true);
  expect(root(fixture).querySelector('h1')?.textContent).toContain('Calendar');
  expect(root(fixture).querySelector('table')).toBeNull();
  expect(root(fixture).querySelector('select')).toBeNull();
  expect(root(fixture).querySelector('ul')).toBeNull();
});
```

  and in `shows the empty state for unreadable saved data` keep `toContain('Nothing to show yet')` (drop the trailing period).
  - Add the new behaviour tests (the fake date is already 2026-12-22):

```ts
describe('look and summary', () => {
  it('centres the grid in a fit-content wrapper inside one card (AC6)', async () => {
    const { fixture } = await createPage(fourHabits());
    const wrapper = root(fixture).querySelector('table')?.parentElement as HTMLElement;
    expect(wrapper.classList).toContain('mx-auto');
    expect(wrapper.classList).toContain('w-fit');
    expect(root(fixture).querySelectorAll('app-card')).toHaveLength(1);
  });

  it('labels the months above the grid and the labels span the 13 columns (AC6)', async () => {
    const { fixture } = await createPage(fourHabits());
    const labels = Array.from(root(fixture).querySelectorAll('thead th'));
    expect(texts(labels)).toEqual(['Oct', 'Nov', 'Dec']);
    const spans = labels.map((label) => Number(label.getAttribute('colspan')));
    expect(spans).toEqual([4, 5, 4]);
    expect(spans.reduce((sum, span) => sum + span, 0)).toBe(13);
    expect(root(fixture).querySelector('thead')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('summarises days with a habit done and the best day for all habits (AC6)', async () => {
    const { fixture } = await createPage(fourHabits());
    expect(texts(root(fixture).querySelectorAll('#heatmap-summary p'))).toEqual([
      'Days with a habit done: 4 of 84',
      'Best day: Sun, Dec 20 (4 of 4)',
    ]);
    expect(root(fixture).querySelector('#heatmap-summary')?.closest('[aria-live]')).toBeNull();
  });

  it('summarises the days done for one picked habit', async () => {
    const { fixture } = await createPage(fourHabits());
    await choose(fixture, 'Run');
    expect(texts(root(fixture).querySelectorAll('#heatmap-summary p'))).toEqual([
      'Days done: 3 of 84',
    ]);
  });

  it('says none are done yet when nothing was completed', async () => {
    const { fixture } = await createPage([habit('Read', [])]);
    expect(texts(root(fixture).querySelectorAll('#heatmap-summary p'))).toEqual([
      'No habits done in the last 12 weeks yet.',
    ]);
  });

  it('picks the latest day when two days tie for best', async () => {
    const { fixture } = await createPage([habit('Read', ['2026-12-10', '2026-12-18'])]);
    await choose(fixture, '');
    expect(texts(root(fixture).querySelectorAll('#heatmap-summary p'))[1]).toBe(
      'Best day: Fri, Dec 18 (1 of 1)',
    );
  });

  it('uses the theme tokens for the shades and the today ring', async () => {
    const { fixture } = await createPage(fourHabits());
    expect(cellOn(fixture, '2026-12-20').classList).toContain('bg-heat-3');
    expect(cellOn(fixture, '2026-12-16').classList).toContain('bg-heat-0');
    expect(cellOn(fixture, '2026-12-22').classList).toContain('ring-ink');
  });
});
```

  Existing shade (`data-level`), keyboard, details, picker and HTML-name tests stay as they are.

- [ ] **Step 2: Run to verify it fails.** `npx ng test --watch=false --include src/app/heatmap/heatmap-page.spec.ts`. Expected: FAIL.

- [ ] **Step 3: Implement `heatmap-page.ts`.** Add `Card` and `Icon` to `imports`; import `buildHeatmapDays`, `buildMonthLabels`, `summarizeHeatmap`, `describeActiveDays`, `describeDaysDone`, `describeBestDay`, `NO_DAYS_DONE_TEXT`. Change `SHADE_CLASSES` to `{ 0: 'bg-heat-0', 1: 'bg-heat-1', 2: 'bg-heat-2', 3: 'bg-heat-3' }` and `TODAY_RING_CLASSES` to `'ring-2 ring-ink'`. Add a `SUMMARY_DATE_FORMAT = 'EEE, MMM d'` constant and these members:

```ts
protected readonly monthLabels = computed(() =>
  buildMonthLabels(buildHeatmapRows(this.store.today())),
);

private readonly habitsInView = computed<readonly Habit[]>(() => {
  const habit = this.selectedHabit();
  return habit === null ? this.store.habits() : [habit];
});

private readonly summary = computed(() =>
  summarizeHeatmap(buildHeatmapDays(this.store.today()), this.habitsInView()),
);

protected readonly summaryLines = computed<string[]>(() => {
  const { activeDays, bestDay } = this.summary();
  if (bestDay === null) {
    return [NO_DAYS_DONE_TEXT];
  }
  if (this.selectedHabit() !== null) {
    return [describeDaysDone(activeDays, HEATMAP_DAYS)];
  }
  const day = formatDate(localDateKeyToDate(bestDay.date), SUMMARY_DATE_FORMAT, LOCALE);
  return [
    describeActiveDays(activeDays, HEATMAP_DAYS),
    describeBestDay(day, bestDay.done, this.store.habits().length),
  ];
});
```

  (`habitsInView` and `summary` must be declared before `summaryLines`; `selectedHabit` is already declared earlier.) Replace `heatmap-page.html`, keeping the existing explanatory comment and the `eslint-disable-next-line` line directly above `<table`, `(mouseleave)`/`(keydown)` wiring, `role="grid"`, `aria-label`, the roving `tabindex`, `data-date`, `data-level`, `aria-label` bindings and `#dayCell`:

```html
<main class="mx-auto flex max-w-xl flex-col gap-4 px-4 py-6 sm:px-6">
  <h1 class="text-2xl font-extrabold">Calendar</h1>
  @if (store.habits().length === 0) {
    <app-card>
      <div class="flex flex-col items-center gap-3 py-4 text-center">
        <app-icon name="calendar" class="size-10 text-accent" />
        <h2 class="text-xl font-bold">Nothing to show yet</h2>
        <p class="text-muted">
          Add a habit on the <a routerLink="/" class="text-accent underline">Habits page</a> to see
          your calendar.
        </p>
        <a routerLink="/" class="rounded-full bg-accent px-5 py-2 font-bold text-on-accent"
          >Go to Habits</a
        >
      </div>
    </app-card>
  } @else {
    <app-card>
      <div class="flex flex-col gap-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <p class="font-medium">Last 12 weeks</p>
          <div class="flex items-center gap-2">
            <label for="heatmap-habit">Show</label>
            <select
              #picker
              id="heatmap-habit"
              class="rounded-xl border border-line bg-card px-2 py-1"
              (change)="selectedHabitId.set(picker.value)"
            >
              <option value="">All habits</option>
              @for (habit of store.habits(); track habit.id) {
                <option [value]="habit.id">{{ habit.name }}</option>
              }
            </select>
          </div>
        </div>
        <div class="mx-auto w-fit">
          <!-- (keep the existing two comments and the eslint-disable line here) -->
          <table
            role="grid"
            aria-label="Habit calendar, last 12 weeks"
            class="border-separate border-spacing-[3px] sm:border-spacing-1"
            (mouseleave)="hoveredDate.set(null)"
            (keydown)="onKeydown($event)"
          >
            <thead aria-hidden="true">
              <tr>
                <td></td>
                @for (label of monthLabels(); track $index) {
                  <th
                    scope="col"
                    [attr.colspan]="label.span"
                    class="text-left text-xs font-normal text-muted"
                  >
                    {{ label.text }}
                  </th>
                }
              </tr>
            </thead>
            <tbody>
              <!-- rows exactly as before, with the day cell classes changed to:
                   class="size-3.5 rounded-sm sm:size-4 focus:outline-2 focus:outline-offset-2 focus:outline-accent"
                   and the weekday <th> class "pr-1 text-left text-xs font-normal text-muted" -->
            </tbody>
          </table>
        </div>
        <p id="heatmap-details" class="text-sm">{{ details() }}</p>
        <ul class="flex flex-wrap gap-4 text-sm">
          <!-- legend items exactly as before; swatch class "size-4 rounded-sm" -->
        </ul>
        <div id="heatmap-summary" class="flex flex-col gap-1 text-sm">
          @for (line of summaryLines(); track $index) {
            <p>{{ line }}</p>
          }
        </div>
      </div>
    </app-card>
  }
</main>
```

  The two HTML comments marked "rows exactly as before" / "legend items exactly as before" above stand for the existing `@for` blocks, moved unchanged inside the new wrappers with only the class changes named there — do not leave the comments in the file. The summary is plain text, not a live region.

- [ ] **Step 4: Run to verify it passes.** `npx ng test --watch=false --include "src/app/heatmap/**/*.spec.ts"`, then `npm run lint` (the template accessibility rules stay on) and `npx prettier --check src`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/heatmap
git commit -m "feat(heatmap): restyle the Calendar page with month labels, summary and theme shades"
```

### Task 14 [SampleRepoAIDLC_FE]: README, leftover-style sweep and final checks

**Files:**

- Modify: `README.md`

**Interfaces:**

- Consumes: everything above.
- Produces: the user-facing documentation update and a green, reviewable branch.

- [ ] **Step 1: Update `README.md`.** In the opening paragraph add that the app has a bright light and dark look. Add a `## Look and feel` section (before `## About your data`) saying, in plain sentences: the app follows your device's light or dark setting until you press the sun/moon button in the header, and then keeps that choice on this device; animations are skipped when your device asks for reduced motion; the layout works from 360px wide; the look needs a current browser (Chrome 123, Firefox 120 or Safari 17.5 or newer) because the colours use `light-dark()`; a saved theme can show the device's theme for a split second when the app opens. In `## About your data`, replace "The Calendar page only reads the check-offs already saved with each habit and stores nothing new." with: "The Calendar page only reads the check-offs already saved with each habit and stores nothing new. The light/dark choice is the only other thing saved: it sits in localStorage under its own key, separate from your habits, and is cleared after 365 days without opening the app."

- [ ] **Step 2: Sweep for leftover old styling.** Run `grep -rnE "dark:|gray-[0-9]|blue-[0-9]|green-[0-9]|red-[0-9]|underline" src --include=*.html --include=*.ts`. Expected: no stock-colour or `dark:` matches in any template or component; the only `underline` match is the Calendar empty state's text link (`text-accent underline`). Anything else found: replace it with the token from Global Constraints and update the test that pinned it.

- [ ] **Step 3: Run every gate.** `npm test`, `npm run lint`, `npx prettier --check .`, `npm run build`. Expected: all pass. Fix with `npx prettier --write <file>` for formatting only. Confirm `src/index.html` has no `<script>` added by this work.

- [ ] **Step 4: Manual checks** (jsdom can't do these; record the result of each in the PR description):
  - Run `npm start`. In browser dev tools emulate dark mode, then reduced motion, then a 360px-wide viewport, on both pages: no sideways scroll, every action usable, no pop or bounce with reduced motion, the header shows the name on row 1 and the nav and the switch on row 2 (AC7, AC8).
  - With the device in light, then in dark: the header button flips the theme both ways; reload keeps the choice; clear site data and the device setting applies again.
  - Tab through both pages: every control is reachable in header order (name, nav, switch, page) and shows the violet outline; the heatmap grid keeps its single Tab stop and arrow keys (AC9).
  - Check the design's text pairs with a contrast checker in both themes (the planning-time ratios were 4.80:1 or better); if one fails, nudge that token one Tailwind step in `src/styles.css` and say so in the PR.
  - Tick every habit: the Today card turns to "All done for today!" with one bounce; reload with habits already done: nothing pops.

- [ ] **Step 5: Commit**

```bash
git add README.md
git commit -m "docs: describe the look and feel and the saved theme choice"
```
