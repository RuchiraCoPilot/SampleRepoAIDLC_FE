# Habit list app Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Create a new Angular app in `SampleRepoAIDLC_FE` where a person adds, sees and deletes habits (inline "Yes / No" confirmation), saved in the browser's localStorage with a 365-day inactivity expiry.

**Architecture:** A root `HabitStore` service keeps the habits in signals and is the only code that touches browser storage, through a plain `habit-storage.ts` module. Name validation is a plain function (`habit-name.ts`). Three small standalone OnPush components (`habits-page`, `add-habit-form`, `habit-row`) read the store's signals and call its methods. No routing, no backend.

**Tech Stack:** Node 24 LTS, Angular 22 (CLI scaffold, standalone, zoneless), TypeScript `~6.0`, signals, Vitest + jsdom through `ng test`, angular-eslint, Prettier, Tailwind CSS 4, npm with a committed `package-lock.json`.

**Spec:** `docs/specs/TASK-2-habit-list-app-design.md` (approved at commit `b54b6e8bde0df57df651e4cf41493902bf0af6a5`)

## Global Constraints

Every task's requirements include these (values copied from the design and the org Angular stack, `frontend/angular`).

- Node 24 LTS (24.15 or newer), Angular 22 created with the Angular CLI, TypeScript `~6.0` with `"strict": true` and `angularCompilerOptions.strictTemplates: true` (ANG-01).
- Standalone components only, no NgModules; zoneless (`zone.js` is not a dependency); every component sets `changeDetection: ChangeDetectionStrategy.OnPush` (ANG-02).
- Local state in signals; no state-management library and no UI component library (ticket constraint).
- Validation and parsing live in plain functions outside components (ANG-04).
- Render user data with interpolation only: no `[innerHTML]`, no `bypassSecurityTrust*` (ANG-10, WEB-30).
- Accessibility: labelled inputs, keyboard operable, messages in an `aria-live` region (ANG-09).
- npm with a committed `package-lock.json`; `npm run lint`, `npm test`, `npm run build` and `npx prettier --check .` pass before a PR; keep the generated `.prettierrc` (ANG-11, ANG-12).
- Tests: `ng test` (`@angular/build:unit-test`, Vitest, jsdom), `TestBed`, tests next to the code, an in-memory `Storage` fake and fake timers; no test touches the real `localStorage` or depends on another test (ANG-13).
- Tailwind CSS 4 utility classes through `@tailwindcss/postcss`; no second styling approach (ANG-14).
- Storage: key `habit-tracker`, value `{ "version": 1, "lastUsedAt": <ISO>, "habits": [...] }`, expiry 365 days; only habit names and timestamps are stored.
- Habit name: trimmed, 1 to 100 characters, duplicates blocked ignoring case.
- File names have no `.component` suffix; one concept per file; at most 3 parameters per function; no `any`; no `console.log`; booleans prefixed `is`/`has`/`should`; constants `UPPER_SNAKE_CASE`.
- Exact user-facing strings (straight quotes, em dash in the save message):
  - `Please enter a habit name.`
  - `You're already tracking "<trimmed name>".`
  - `Habit names can be at most 100 characters.`
  - `No habits yet. Add your first habit above to get started.`
  - `Couldn't save your habits in this browser — changes will be lost on reload.`
  - Row confirmation: `Delete "<name>"?` followed by buttons `Yes` and `No`.
- Commit messages follow Conventional Commits (`type(scope): subject`).

## Review Focus

Inputs and conditions the design implies but no acceptance criterion exercises, most likely first. Each has its test in the task that owns the code.

- A name made only of tabs, newlines or non-breaking spaces is rejected as empty (Task 2).
- A habit name containing HTML such as `<b>x</b>` is shown as plain text, never as markup (Task 4).
- Saved data with one invalid habit entry, or a `lastUsedAt` in the future (clock moved back), neither crashes the app nor wipes good data: the invalid entry makes the whole value unreadable (empty list), a future date is not treated as expired (Task 3).
- Pressing Add twice in a row with the same name adds it once; the second is a duplicate (Task 5).
- A row waiting for "Yes / No" stays waiting for the same habit when another row is deleted, not for whichever habit moves into its place (Task 7).

## Repo map

| Order | Repo | Tasks | What changes |
|---|---|---|---|
| 1 | SampleRepoAIDLC_FE | 1–7 | New Angular app: scaffold and tooling, name validation, storage module, `HabitStore`, `habit-row`, `add-habit-form`, `habits-page` + `App` + README |

## Repo 1: SampleRepoAIDLC_FE

All paths below are relative to the repo root (the app lives at `.`). Package check done while planning: every package this plan installs exists on npm with an MIT or Apache-2.0 license (allowed by OSS-16), is an established, actively published project (latest versions published in December 2026), and has a source repository: `@angular/cli`, `@angular/core`, `@angular/build`, `tailwindcss`, `@tailwindcss/postcss`, `postcss`, `angular-eslint`, `prettier`, `typescript` (Apache-2.0), `vitest`, `jsdom`. TypeScript is pinned to `~6.0` because Angular 22 requires `>=6.0 <6.1` (ANG-01), although `7.x` is the newest release.

### Task 1 [SampleRepoAIDLC_FE]: Scaffold the Angular app and tooling

**Files:**
- Create: everything the Angular CLI generates at the repo root (`package.json`, `package-lock.json`, `angular.json`, `tsconfig*.json`, `src/`, `public/`, `.prettierrc`, `.gitignore`, `.editorconfig`)
- Create: `eslint.config.js`, `.postcssrc.json`, `.prettierignore`
- Modify: `tsconfig.json`, `package.json` (scripts, devDependencies), `src/styles.css`, `.gitignore` (only if it misses an entry below)
- Keep unchanged for now: `README.md` (rewritten in Task 7)

**Interfaces:**
- Produces: a runnable CLI app whose `npm test`, `npm run lint`, `npm run build` and `npx prettier --check .` all pass, with `App` at `src/app/app.ts`, specs run by Vitest/jsdom, Tailwind enabled, and no routing.

- [ ] **Step 1: Generate the scaffold in a temporary folder outside the repo**

The CLI refuses a non-empty target, and the repo already has a README. In a temp directory run:
`npx -y @angular/cli@22 new habit-tracker --routing=false --style=css --ssr=false --zoneless --skip-git --package-manager=npm --defaults`
Expected: `habit-tracker/` is created and `npm install` finishes without errors.

- [ ] **Step 2: Copy the scaffold into the repo root**

Copy the generated folder's contents, hidden files included, into the repo root, except its `README.md` and any `.git` folder. Keep the repo's own README and `docs/`.
Expected: `git status` shows the new files and no change to `README.md` or `docs/`.

- [ ] **Step 3: Apply the stack's compiler rules**

In `tsconfig.json` set `"strict": true` under `compilerOptions` and `"strictTemplates": true` under `angularCompilerOptions` (add them if the scaffold omits them). Run `npm install --save-dev typescript@~6.0`. Confirm `package.json` has no `zone.js`.

- [ ] **Step 4: Add linting**

Run `npx ng add angular-eslint --skip-confirmation`, then make sure `package.json` has `"lint": "ng lint"` under `scripts` (add it if missing).

- [ ] **Step 5: Add Tailwind CSS 4 (ANG-14)**

Run `npm install tailwindcss @tailwindcss/postcss postcss`. Create `.postcssrc.json` with `{ "plugins": { "@tailwindcss/postcss": {} } }`. Make the first line of `src/styles.css` `@import "tailwindcss";`.

- [ ] **Step 6: Prettier and git hygiene (ANG-12)**

Run `npm install --save-dev prettier`. Create `.prettierignore` listing `dist/`, `.angular/` and `package-lock.json`. Check `.gitignore` covers `node_modules/`, `dist/`, `.angular/` and `coverage/`; add any missing line (generated output must never be committed). Run `npx prettier --write .` once so the scaffold files conform.

- [ ] **Step 7: Verify everything passes**

Run `npm test -- --no-watch`, `npm run lint`, `npm run build` and `npx prettier --check .`.
Expected: the generated `app.spec.ts` passes, lint reports no errors, the build succeeds and Prettier reports all files formatted.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat(app): scaffold Angular 22 app with lint, Prettier and Tailwind"
```

Before `git add -A`, run `git status` and confirm no `node_modules/`, `dist/` or `.angular/` entries are staged.

### Task 2 [SampleRepoAIDLC_FE]: Habit type and name validation

**Files:**
- Create: `src/app/habits/habit.ts`
- Create: `src/app/habits/habit-name.ts`
- Test: `src/app/habits/habit-name.spec.ts`

**Interfaces:**
- Produces, in `habit.ts`: `export interface Habit { id: string; name: string; createdAt: string }` (`createdAt` is an ISO 8601 timestamp).
- Produces, in `habit-name.ts`:
  - `export const MAX_HABIT_NAME_LENGTH = 100;`
  - `export type HabitNameError = 'required' | 'duplicate' | 'too-long';`
  - `export type HabitNameResult = { ok: true; name: string } | { ok: false; error: HabitNameError };`
  - `export function validateHabitName(rawName: string, existingNames: readonly string[]): HabitNameResult`

- [ ] **Step 1: Write the failing tests in `habit-name.spec.ts`**

```ts
import { validateHabitName, MAX_HABIT_NAME_LENGTH } from './habit-name';

describe('validateHabitName', () => {
  it('returns the trimmed name when valid', () => {
    expect(validateHabitName('  Drink water ', [])).toEqual({ ok: true, name: 'Drink water' });
  });

  it.each(['', '   ', '\t\n', '  '])('rejects %j as required', (raw) => {
    expect(validateHabitName(raw, [])).toEqual({ ok: false, error: 'required' });
  });

  it('allows exactly 100 characters after trimming, rejects 101', () => {
    expect(validateHabitName(` ${'a'.repeat(MAX_HABIT_NAME_LENGTH)} `, []).ok).toBe(true);
    expect(validateHabitName('a'.repeat(MAX_HABIT_NAME_LENGTH + 1), [])).toEqual({
      ok: false,
      error: 'too-long',
    });
  });

  it('rejects a duplicate ignoring case and surrounding spaces', () => {
    expect(validateHabitName('  drink WATER ', ['Drink water'])).toEqual({
      ok: false,
      error: 'duplicate',
    });
  });

  it('checks required before the other rules', () => {
    expect(validateHabitName('   ', [''])).toEqual({ ok: false, error: 'required' });
  });

  it('checks too-long before duplicate', () => {
    const longName = 'a'.repeat(MAX_HABIT_NAME_LENGTH + 1);
    expect(validateHabitName(longName, [longName])).toEqual({ ok: false, error: 'too-long' });
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm test -- --no-watch --include src/app/habits/habit-name.spec.ts`
Expected: FAIL (module `./habit-name` not found).

- [ ] **Step 3: Implement `habit.ts` and `validateHabitName` in `habit-name.ts`**

Use `String.prototype.trim()` (it also trims non-breaking spaces and newlines). Order of checks: required (trimmed is empty), too-long (trimmed length greater than `MAX_HABIT_NAME_LENGTH`), duplicate (trimmed name lower-cased equals any existing name trimmed and lower-cased). Return the trimmed name on success. No Angular imports.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm test -- --no-watch --include src/app/habits/habit-name.spec.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/habits/habit.ts src/app/habits/habit-name.ts src/app/habits/habit-name.spec.ts
git commit -m "feat(habits): add Habit type and name validation"
```

### Task 3 [SampleRepoAIDLC_FE]: Storage module and in-memory storage fake

**Files:**
- Create: `src/app/habits/testing/memory-storage.ts` (test helper, imported only by specs)
- Create: `src/app/habits/habit-storage.ts`
- Test: `src/app/habits/habit-storage.spec.ts`

**Interfaces:**
- Consumes: `Habit` from `./habit`.
- Produces, in `testing/memory-storage.ts`:
  - `export interface MemoryStorage extends Storage { shouldFailReads: boolean; shouldFailWrites: boolean }`
  - `export function createMemoryStorage(): MemoryStorage` — a complete in-memory `Storage`; while `shouldFailReads` is true `getItem` throws, while `shouldFailWrites` is true `setItem` throws.
- Produces, in `habit-storage.ts`:
  - `export const STORAGE_KEY = 'habit-tracker'; export const STORAGE_VERSION = 1; export const EXPIRY_DAYS = 365;`
  - `export function loadHabits(storage: Storage, now: Date): Habit[]`
  - `export function saveHabits(storage: Storage, habits: readonly Habit[], now: Date): boolean`

- [ ] **Step 1: Create `testing/memory-storage.ts`**

Implement `createMemoryStorage()` exactly as the Interfaces block describes (a `Map<string, string>` behind the `Storage` members `length`, `key`, `getItem`, `setItem`, `removeItem`, `clear`; `getItem` returns `null` for a missing key).

- [ ] **Step 2: Write the failing tests in `habit-storage.spec.ts`**

```ts
import { createMemoryStorage } from './testing/memory-storage';
import { loadHabits, saveHabits, STORAGE_KEY, EXPIRY_DAYS } from './habit-storage';
import { Habit } from './habit';

const NOW = new Date('2026-12-17T12:00:00.000Z');
const DAY_IN_MS = 24 * 60 * 60 * 1000;
const HABIT: Habit = { id: 'h1', name: 'Drink water', createdAt: '2026-12-01T08:00:00.000Z' };

function stored(overrides: object): string {
  return JSON.stringify({ version: 1, lastUsedAt: NOW.toISOString(), habits: [HABIT], ...overrides });
}

describe('habit storage', () => {
  beforeEach(() => vi.spyOn(console, 'warn').mockImplementation(() => undefined));
  afterEach(() => vi.restoreAllMocks());

  it('saves in the documented format and loads it back', () => {
    const storage = createMemoryStorage();
    expect(saveHabits(storage, [HABIT], NOW)).toBe(true);
    expect(JSON.parse(storage.getItem(STORAGE_KEY)!)).toEqual({
      version: 1,
      lastUsedAt: NOW.toISOString(),
      habits: [HABIT],
    });
    expect(loadHabits(storage, NOW)).toEqual([HABIT]);
  });

  it('returns [] when nothing is saved', () => {
    expect(loadHabits(createMemoryStorage(), NOW)).toEqual([]);
  });

  it.each([
    ['invalid JSON', '{nope'],
    ['null', 'null'],
    ['wrong version', stored({ version: 2 })],
    ['habits not an array', stored({ habits: 'x' })],
    ['a habit without a name', stored({ habits: [{ id: 'h1', createdAt: HABIT.createdAt }] })],
    ['one invalid habit among valid ones', stored({ habits: [HABIT, { id: 2, name: '', createdAt: 1 }] })],
    ['lastUsedAt not a date', stored({ lastUsedAt: 'yesterday' })],
  ])('treats %s as no habits and warns without the habit names', (_label, raw) => {
    const storage = createMemoryStorage();
    storage.setItem(STORAGE_KEY, raw);
    expect(loadHabits(storage, NOW)).toEqual([]);
    expect(console.warn).toHaveBeenCalledOnce();
    expect(JSON.stringify(vi.mocked(console.warn).mock.calls)).not.toContain('Drink water');
  });

  it('treats a throwing getItem as no habits', () => {
    const storage = createMemoryStorage();
    saveHabits(storage, [HABIT], NOW);
    storage.shouldFailReads = true;
    expect(loadHabits(storage, NOW)).toEqual([]);
  });

  it('keeps data last used exactly 365 days ago', () => {
    const storage = createMemoryStorage();
    storage.setItem(STORAGE_KEY, stored({ lastUsedAt: new Date(NOW.getTime() - EXPIRY_DAYS * DAY_IN_MS).toISOString() }));
    expect(loadHabits(storage, NOW)).toEqual([HABIT]);
  });

  it('clears data last used more than 365 days ago and removes the key', () => {
    const storage = createMemoryStorage();
    storage.setItem(STORAGE_KEY, stored({ lastUsedAt: new Date(NOW.getTime() - EXPIRY_DAYS * DAY_IN_MS - 1).toISOString() }));
    expect(loadHabits(storage, NOW)).toEqual([]);
    expect(storage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('does not treat a lastUsedAt in the future as expired', () => {
    const storage = createMemoryStorage();
    storage.setItem(STORAGE_KEY, stored({ lastUsedAt: new Date(NOW.getTime() + DAY_IN_MS).toISOString() }));
    expect(loadHabits(storage, NOW)).toEqual([HABIT]);
  });

  it('returns false instead of throwing when the write fails', () => {
    const storage = createMemoryStorage();
    storage.shouldFailWrites = true;
    expect(saveHabits(storage, [HABIT], NOW)).toBe(false);
  });
});
```

Run Prettier on the file afterwards (long lines above wrap to the 100-column `printWidth`).

- [ ] **Step 3: Run the tests to verify they fail**

Run: `npm test -- --no-watch --include src/app/habits/habit-storage.spec.ts`
Expected: FAIL (module `./habit-storage` not found).

- [ ] **Step 4: Implement `habit-storage.ts` (no Angular imports)**

- `loadHabits`: read `STORAGE_KEY`; a missing value returns `[]`. Parse and check the shape with a private type guard: an object with `version === STORAGE_VERSION`, `lastUsedAt` a string that parses to a valid date, `habits` an array in which every entry has a string `id`, a non-empty string `name` and a string `createdAt`. Any failure (invalid JSON, wrong shape, a throwing `getItem`) returns `[]` and calls `console.warn('Saved habit data was ignored')` once, without logging any value from the stored data. If `now` is more than `EXPIRY_DAYS` days after `lastUsedAt`, call `storage.removeItem(STORAGE_KEY)` and return `[]` silently. A `lastUsedAt` after `now` is not expired. Name the millisecond-per-day figure as a constant.
- `saveHabits`: `setItem(STORAGE_KEY, JSON.stringify({ version: STORAGE_VERSION, lastUsedAt: now.toISOString(), habits }))` inside a `try`; return `true`, or `false` when it throws.

- [ ] **Step 5: Run the tests to verify they pass**

Run: `npm test -- --no-watch --include src/app/habits/habit-storage.spec.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/app/habits/testing/memory-storage.ts src/app/habits/habit-storage.ts src/app/habits/habit-storage.spec.ts
git commit -m "feat(habits): add localStorage persistence with 365-day expiry"
```

### Task 4 [SampleRepoAIDLC_FE]: `habit-row` component

**Files:**
- Create: `src/app/habits/habit-row.ts`
- Create: `src/app/habits/habit-row.html`
- Test: `src/app/habits/habit-row.spec.ts`

**Interfaces:**
- Consumes: `Habit` from `./habit`.
- Produces: `export class HabitRow` (selector `app-habit-row`, standalone, `OnPush`) with `habit = input.required<Habit>()`, `deleteConfirmed = output<void>()` and a local `isConfirming = signal(false)`.

- [ ] **Step 1: Write the failing tests in `habit-row.spec.ts`**

```ts
import { TestBed, ComponentFixture } from '@angular/core/testing';
import { HabitRow } from './habit-row';
import { Habit } from './habit';

const HABIT: Habit = { id: 'h1', name: 'Drink water', createdAt: '2026-12-01T08:00:00.000Z' };

async function createRow(habit: Habit = HABIT): Promise<ComponentFixture<HabitRow>> {
  const fixture = TestBed.createComponent(HabitRow);
  fixture.componentRef.setInput('habit', habit);
  await fixture.whenStable();
  return fixture;
}

function button(fixture: ComponentFixture<HabitRow>, label: string): HTMLButtonElement | undefined {
  const buttons: HTMLButtonElement[] = Array.from(fixture.nativeElement.querySelectorAll('button'));
  return buttons.find((candidate) => candidate.textContent?.trim() === label);
}

describe('HabitRow', () => {
  it('shows the name and a Delete button, with no prompt', async () => {
    const fixture = await createRow();
    expect(fixture.nativeElement.textContent).toContain('Drink water');
    expect(button(fixture, 'Delete')).toBeDefined();
    expect(button(fixture, 'Yes')).toBeUndefined();
  });

  it('asks for confirmation after Delete', async () => {
    const fixture = await createRow();
    button(fixture, 'Delete')!.click();
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Delete "Drink water"?');
    expect(button(fixture, 'Yes')).toBeDefined();
    expect(button(fixture, 'No')).toBeDefined();
    expect(button(fixture, 'Delete')).toBeUndefined();
  });

  it('emits deleteConfirmed once on Yes', async () => {
    const fixture = await createRow();
    const emitted = vi.fn();
    fixture.componentInstance.deleteConfirmed.subscribe(emitted);
    button(fixture, 'Delete')!.click();
    await fixture.whenStable();
    button(fixture, 'Yes')!.click();
    expect(emitted).toHaveBeenCalledOnce();
  });

  it('on No hides the prompt, emits nothing and focuses Delete', async () => {
    const fixture = await createRow();
    const emitted = vi.fn();
    fixture.componentInstance.deleteConfirmed.subscribe(emitted);
    button(fixture, 'Delete')!.click();
    await fixture.whenStable();
    button(fixture, 'No')!.click();
    await fixture.whenStable();
    expect(button(fixture, 'Yes')).toBeUndefined();
    expect(emitted).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(button(fixture, 'Delete'));
  });

  it('shows a name containing HTML as plain text', async () => {
    const fixture = await createRow({ ...HABIT, name: '<b>bold</b>' });
    expect(fixture.nativeElement.textContent).toContain('<b>bold</b>');
    expect(fixture.nativeElement.querySelector('b')).toBeNull();
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm test -- --no-watch --include src/app/habits/habit-row.spec.ts`
Expected: FAIL (module `./habit-row` not found).

- [ ] **Step 3: Implement `HabitRow` in `habit-row.ts` with `habit-row.html`**

External template file, Tailwind utility classes for layout. The template shows the name by interpolation only. Without confirmation: the name and a `Delete` button (give it `[attr.aria-label]` `Delete <name>` so screen-reader users can tell rows apart; its visible text stays `Delete`). While `isConfirming()`: the text `Delete "<name>"?` and two buttons, `Yes` (emits `deleteConfirmed`) and `No` (sets `isConfirming` to false and moves focus to the Delete button once it has been rendered again: a `viewChild` on the Delete button plus `afterNextRender` with the component's injector).

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm test -- --no-watch --include src/app/habits/habit-row.spec.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/habits/habit-row.ts src/app/habits/habit-row.html src/app/habits/habit-row.spec.ts
git commit -m "feat(habits): add habit row with inline delete confirmation"
```

### Task 5 [SampleRepoAIDLC_FE]: `HabitStore` service

**Files:**
- Create: `src/app/habits/habit-store.ts`
- Test: `src/app/habits/habit-store.spec.ts`

**Interfaces:**
- Consumes: `Habit`; `validateHabitName`, `HabitNameResult`; `loadHabits`, `saveHabits`; `createMemoryStorage` and `MemoryStorage` (tests).
- Produces, in `habit-store.ts`:
  - `export const HABIT_STORAGE: InjectionToken<Storage>` — created with `new InjectionToken<Storage>('HABIT_STORAGE', { factory: () => localStorage })`.
  - `export class HabitStore` (`@Injectable({ providedIn: 'root' })`) with `readonly habits: Signal<readonly Habit[]>`, `readonly saveFailed: Signal<boolean>`, `add(rawName: string): HabitNameResult` and `remove(id: string): void`.

- [ ] **Step 1: Write the failing tests in `habit-store.spec.ts`**

Setup shared by the tests:

```ts
const START = new Date('2026-12-17T12:00:00.000Z');

function createStore(storage: Storage): HabitStore {
  TestBed.configureTestingModule({ providers: [{ provide: HABIT_STORAGE, useValue: storage }] });
  return TestBed.inject(HabitStore);
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(START);
});
afterEach(() => vi.useRealTimers());
```

Tests (each builds its own `createMemoryStorage()`):
- `add` with `'  Drink water '` returns `{ ok: true, name: 'Drink water' }`, `habits()` holds one habit with that name, a non-empty `id` and `createdAt` equal to `START.toISOString()`, and `loadHabits(storage, START)` returns the same list.
- `add('')` returns `{ ok: false, error: 'required' }`; `add('drink WATER')` after `'Drink water'` returns `{ ok: false, error: 'duplicate' }`; in both cases `habits()` is unchanged.
- Adding `'Drink water'` twice in a row adds it once: the first result is ok, the second is `{ ok: false, error: 'duplicate' }`, and `habits()` has length 1.
- `remove(id)` of the first of two habits leaves only the second in `habits()` and in storage.
- After adding habits, `TestBed.resetTestingModule()` and `createStore(sameStorage)` shows the same habits (AC5); after a `remove`, a fresh store on the same storage no longer shows that habit (AC6).
- Start-up re-save: seed the storage with `saveHabits(storage, [habit], new Date('2026-06-01T00:00:00.000Z'))`, create the store, and the stored `lastUsedAt` equals `START.toISOString()`.
- Start-up on empty storage writes nothing (`storage.getItem(STORAGE_KEY)` is `null`).
- With `storage.shouldFailWrites = true`, `add('Drink water')` still returns ok and `habits()` still holds it, and `saveFailed()` is `true`; after `shouldFailWrites = false` and one more successful `add`, `saveFailed()` is `false`.
- Unreadable saved data (`storage.setItem(STORAGE_KEY, '{nope')`, with `console.warn` mocked) gives an empty `habits()`.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm test -- --no-watch --include src/app/habits/habit-store.spec.ts`
Expected: FAIL (module `./habit-store` not found).

- [ ] **Step 3: Implement `HabitStore` and `HABIT_STORAGE` in `habit-store.ts`**

Get the storage with `inject(HABIT_STORAGE)`. Keep private writable signals and expose them read-only with `asReadonly()`. In the constructor: `loadHabits(storage, new Date())`, then, only when the list is not empty, one `saveHabits` call whose result goes to `saveFailed` (this resets the 365-day clock). `add`: validate against the current names, return the failure result untouched, otherwise append `{ id: crypto.randomUUID(), name, createdAt: new Date().toISOString() }`, save, and return the success result. `remove`: filter the list by `id`, then save. One private method saves the current list and sets `saveFailed` to the negation of the result.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm test -- --no-watch --include src/app/habits/habit-store.spec.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/habits/habit-store.ts src/app/habits/habit-store.spec.ts
git commit -m "feat(habits): add HabitStore with signals and persistence"
```

### Task 6 [SampleRepoAIDLC_FE]: `add-habit-form` component

**Files:**
- Create: `src/app/habits/add-habit-form.ts`
- Create: `src/app/habits/add-habit-form.html`
- Test: `src/app/habits/add-habit-form.spec.ts`

**Interfaces:**
- Consumes: `HabitStore` (`add`, `habits`), `HABIT_STORAGE`, `HabitNameError`, `createMemoryStorage`.
- Produces: `export class AddHabitForm` (selector `app-add-habit-form`, standalone, `OnPush`), no inputs or outputs.

- [ ] **Step 1: Write the failing tests in `add-habit-form.spec.ts`**

Setup: provide `HABIT_STORAGE` with `createMemoryStorage()`, create the component, `inject(HabitStore)` from `TestBed`. Helpers: `typeName(fixture, value)` sets the input's `value` and dispatches an `input` event; `submit(fixture)` dispatches `new Event('submit', { cancelable: true })` on the `form` element; the error text is read from the `[aria-live]` element. Fixtures must be attached to the document (`TestBed` does this) so focus can be checked. Tests:
- Typing `Drink water` and submitting leaves `store.habits()` with that name (AC3), empties the input, and `document.activeElement` is the input.
- Empty, then `'   '`, then `'\t\n'` each show `Please enter a habit name.` in the `[aria-live]` region and add nothing (AC4).
- Typing `' Drink water '` after `Drink water` exists shows `You're already tracking "Drink water".` and the list keeps one habit.
- 101 characters show `Habit names can be at most 100 characters.`
- After an error, typing in the input removes the message.
- The input has an associated `<label>` (query the label's `for` against the input's `id`).

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm test -- --no-watch --include src/app/habits/add-habit-form.spec.ts`
Expected: FAIL (module `./add-habit-form` not found).

- [ ] **Step 3: Implement `AddHabitForm`**

Template: a `<form>` with a `<label>` ("Habit name") tied to a text input, an `Add` submit button (Enter submits), and an element with `aria-live="polite"` that always exists and shows the error text (so screen readers announce it). No `FormsModule`: keep the input's text in a signal updated by the `input` event and bound with `[value]`. On submit: call `store.add(text)`; on success clear the text (and the input's displayed value) and focus the input through a `viewChild` element reference; on failure set the error message from the failed result. A private method maps `HabitNameError` to the exact strings in Global Constraints (the duplicate message uses the trimmed typed text). Typing sets the error back to empty.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm test -- --no-watch --include src/app/habits/add-habit-form.spec.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/habits/add-habit-form.ts src/app/habits/add-habit-form.html src/app/habits/add-habit-form.spec.ts
git commit -m "feat(habits): add form to add a habit with validation messages"
```

### Task 7 [SampleRepoAIDLC_FE]: Habits page, `App` wiring and README

**Files:**
- Create: `src/app/habits/habits-page.ts`
- Create: `src/app/habits/habits-page.html`
- Test: `src/app/habits/habits-page.spec.ts`
- Modify: `src/app/app.ts`, `src/app/app.html`, `src/app/app.spec.ts`, `src/app/app.css` (empty it, or delete it and its `styleUrl`, if the scaffold made one)
- Modify: `README.md`

**Interfaces:**
- Consumes: `HabitStore` (`habits`, `saveFailed`, `remove`), `AddHabitForm`, `HabitRow`, `HABIT_STORAGE`, `saveHabits`, `loadHabits`, `createMemoryStorage`.
- Produces: `export class HabitsPage` (selector `app-habits-page`, standalone, `OnPush`); `App` renders `<app-habits-page />` only.

- [ ] **Step 1: Write the failing tests**

`habits-page.spec.ts` (provide `HABIT_STORAGE` with a `createMemoryStorage()` per test, seed habits with `saveHabits` before creating the component, click helpers find buttons by their text like Task 4):
- No habits: the text `No habits yet. Add your first habit above to get started.` is shown and there is no `ul` (AC2).
- Two seeded habits `Drink water`, `Read` are listed in that order and the empty-state text is absent.
- With one seeded habit and `storage.shouldFailWrites = true` set before the component is created, `Couldn't save your habits in this browser — changes will be lost on reload.` is shown.
- Delete then Yes on `Drink water` removes it from the page, and `loadHabits` on the same storage no longer has it (AC6).
- Delete then No keeps it listed (AC7).
- A row's confirmation follows its habit: seed `A` and `B`; press Delete on `B`; press Delete then Yes on `A`; `B` is still listed and still shows `Delete "B"?` with its Yes and No buttons.
- The page has a heading `Habits` (an `h1`).

`app.spec.ts`: replace the scaffold's test with one that provides `HABIT_STORAGE` with `createMemoryStorage()`, creates `App`, and expects the rendered output to contain an `app-habits-page` element and the heading `Habits` (AC1).

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm test -- --no-watch`
Expected: FAIL in `habits-page.spec.ts` (module not found) and in `app.spec.ts`.

- [ ] **Step 3: Implement `HabitsPage` and wire `App`**

`HabitsPage` imports `AddHabitForm` and `HabitRow` and injects `HabitStore`. Template: `<h1>Habits</h1>`, `<app-add-habit-form />`, the save-failed message in an element with `role="alert"` shown only while `store.saveFailed()`, then either the empty-state paragraph or a `<ul>` with `@for (habit of store.habits(); track habit.id)`, each `<li>` holding `<app-habit-row [habit]="habit" (deleteConfirmed)="store.remove(habit.id)" />`. Tracking by `habit.id` is what keeps a row's confirmation with its own habit. `App`: standalone, `OnPush`, imports only `HabitsPage`, template `<app-habits-page />`; remove the scaffold's title, welcome markup and any `RouterOutlet`.

- [ ] **Step 4: Run the whole suite to verify it passes**

Run: `npm test -- --no-watch`
Expected: PASS for every spec file.

- [ ] **Step 5: Write the README**

Replace `README.md` with: the app's name and one-line purpose; prerequisites (Node 24 LTS, npm); install (`npm ci`); run (`npm start`, then open the printed local address); test (`npm test`); lint (`npm run lint`); format check (`npx prettier --check .`); build (`npm run build`); and a short note that habits are saved in the browser's localStorage only, are cleared after 365 days without opening the app, and are removed by clearing browser data.

- [ ] **Step 6: Run all checks**

Run: `npm test -- --no-watch`, `npm run lint`, `npm run build`, `npx prettier --check .`
Expected: all four succeed. Then check AC1 by hand: `npm start`, open the printed address, and see the Habits page with the empty-state message (stop the dev server afterwards).

- [ ] **Step 7: Commit**

```bash
git add src/app README.md
git commit -m "feat(habits): add habits page and wire it into the app"
```

Before committing, run `git status` and confirm nothing from `node_modules/`, `dist/` or `.angular/` is staged.
