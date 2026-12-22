# Habit check-off Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let a person tick off each habit they did today in the Angular habit tracker, with today's date shown on the page and each habit's completed dates (local calendar date) saved in localStorage.

**Architecture:** Each `Habit` gets a `completedDates: string[]` of local `YYYY-MM-DD` keys, stored inside the existing saved value, which moves to `version: 2` and migrates version 1 on load. `HabitStore` (still the only code that touches storage) gains a read-only `today` signal fixed at start-up plus `isDoneToday` and `setDoneToday`. `HabitRow` gets a labelled native checkbox and a `doneChange` output; `HabitsPage` shows the date through `DatePipe` and wires the rows to the store. Deleting a habit already drops its dates, because they live in its record.

**Tech Stack:** Angular 22 (standalone, zoneless, `OnPush`, signals), TypeScript `~6.0` strict, Tailwind CSS 4, Vitest + jsdom through `ng test`, angular-eslint, Prettier. No new packages.

**Spec:** `docs/specs/TASK-3-habit-check-off-design.md` (approved at commit `41b65dec6ed312d0faab5177e4b44fa52e93aad0`)

## Global Constraints

Every task's requirements include these (values copied from the design; the repo's own Project Context is `docs/specs/TASK-2-habit-list-app-design.md` and `docs/plans/TASK-2-habit-list-app-plan.md`).

- Saved value: key `habit-tracker`, `{ "version": 2, "lastUsedAt": <ISO>, "habits": [{ id, name, createdAt, completedDates }] }`; `STORAGE_VERSION = 2`; version 1 is migrated by adding `completedDates: []`; any other version, or a `completedDates` that is missing on version 2, not an array, or holding a non-date entry, is unreadable (`[]` plus the existing `console.warn`, which never contains habit names). Expiry stays 365 days. Dates are never pruned.
- A date key is `"YYYY-MM-DD"` built from the **local** year, month (`getMonth() + 1`) and day, zero-padded; never `toISOString()`, and never `new Date("YYYY-MM-DD")` (that parses as UTC).
- `today` is the local date key when the store is created and does not change until a reload. Only today can be ticked or unticked.
- Exact user-facing strings: `Today: <fullDate>` (Angular `DatePipe` `fullDate`, default `en-US`, e.g. `Today: Friday, December 18, 2026`); checkbox accessible name `Done today: <habit name>`; done name classes `line-through text-gray-500`; the existing save-failed message `Couldn't save your habits in this browser — changes will be lost on reload.` is reused unchanged.
- Standalone components, every component `OnPush`, signals for local state, Tailwind utility classes only (ANG-02, ANG-14); render names with interpolation only, never `[innerHTML]` or `bypassSecurityTrust*` (ANG-10, WEB-30); the checkbox is native, labelled and keyboard operable (ANG-09); validation and date logic in plain functions outside components (ANG-04).
- Tests: `ng test` (Vitest, jsdom), `TestBed`, specs next to the code, the in-memory `Storage` from `testing/memory-storage.ts` provided through `HABIT_STORAGE`; **fixed test dates are built in local time** (`new Date(2026, 11, 18, 9, 0)`) so they pass in every timezone; no test touches the real `localStorage` or depends on another test.
- Code style: file names without a `.component` suffix, no `any`, no `console.log`, booleans prefixed `is`/`has`/`should`, constants `UPPER_SNAKE_CASE`, at most 3 parameters per function, bracket access (`candidate['id']`) on `Record<string, unknown>` like the existing code.
- Before a PR: `npm test`, `npm run lint`, `npm run build` and `npx prettier --check .` all pass (ANG-11, ANG-12). Commit messages follow Conventional Commits (`type(scope): subject`).

## Review Focus

Inputs and conditions the design implies but no acceptance criterion exercises, most likely first. Each has its test in the task that owns the code.

- A date late in the evening (or any moment where the UTC date differs from the local date) must give the local date key, not the UTC one (Task 1).
- A page left open past midnight keeps showing the old date, and a tick made then is recorded for that date, not the new day (Task 3).
- Saved version-1 data that is already older than 365 days is still cleared after migration, not resurrected as version 2 (Task 2).
- Saved data where today's date is listed twice in a habit: unticking removes it completely, so the box does not stay ticked (Task 3).
- A keyboard user who ticks a box keeps focus on that box after the list re-renders (Task 4).

## Repo map

| Order | Repo | Tasks | What changes |
|---|---|---|---|
| 1 | SampleRepoAIDLC_FE | 1–5 | `local-date.ts`, `Habit.completedDates` + saved format version 2 with version-1 migration, `HabitStore` check-off methods, `HabitRow` checkbox wired through `HabitsPage`, today's date line, README |

## Repo 1: SampleRepoAIDLC_FE

All paths below are relative to the repo root (the app lives at `.`; sources are under `src/app/habits/`). Package check done while planning: this plan adds no package (`DatePipe` comes from `@angular/common`, already a dependency), so no registry or license check applies, and `package.json` / `package-lock.json` do not change. No task produces build output or secret files, so `.gitignore` does not change. Run a single spec with `npm test -- --watch=false --include src/app/habits/<name>.spec.ts`; run everything with `npm test -- --watch=false`.

### Task 1 [SampleRepoAIDLC_FE]: Local date helpers

**Files:**
- Create: `src/app/habits/local-date.ts`
- Test: `src/app/habits/local-date.spec.ts`

**Interfaces:**
- Produces:
  - `toLocalDateKey(date: Date): string` — `YYYY-MM-DD` from `getFullYear()`, `getMonth() + 1`, `getDate()`, zero-padded.
  - `localDateKeyToDate(key: string): Date` — local midnight of that day, built from the parts (never `new Date(key)`).
  - `isLocalDateKey(value: unknown): value is string` — true only for strings matching `^\d{4}-\d{2}-\d{2}$`.

- [ ] **Step 1: Write the failing tests in `local-date.spec.ts`**

```ts
import { isLocalDateKey, localDateKeyToDate, toLocalDateKey } from './local-date';

describe('local date helpers', () => {
  it('formats a morning date as YYYY-MM-DD', () => {
    expect(toLocalDateKey(new Date(2026, 11, 18, 9, 0))).toBe('2026-12-18');
  });

  it('keeps 23:59 local time on the same day', () => {
    expect(toLocalDateKey(new Date(2026, 11, 18, 23, 59))).toBe('2026-12-18');
  });

  it('zero-pads a single-digit month and day', () => {
    expect(toLocalDateKey(new Date(2026, 0, 5, 12, 0))).toBe('2026-01-05');
  });

  it('reads the local year, month and day, never the UTC date', () => {
    const lateEvening = {
      getFullYear: () => 2026,
      getMonth: () => 11,
      getDate: () => 18,
      toISOString: () => '2026-12-19T04:00:00.000Z',
    } as unknown as Date;
    expect(toLocalDateKey(lateEvening)).toBe('2026-12-18');
  });

  it('turns a key back into local midnight of that day', () => {
    const date = localDateKeyToDate('2026-12-18');
    expect([date.getFullYear(), date.getMonth(), date.getDate(), date.getHours()]).toEqual([
      2026, 11, 18, 0,
    ]);
  });

  it('accepts only YYYY-MM-DD strings as date keys', () => {
    expect(isLocalDateKey('2026-12-18')).toBe(true);
    for (const bad of ['2026-1-8', '18-12-2026', '2026-12-18T00:00', '', 20261218, null]) {
      expect(isLocalDateKey(bad)).toBe(false);
    }
  });
});
```

- [ ] **Step 2: Run the spec to verify it fails**

Run: `npm test -- --watch=false --include src/app/habits/local-date.spec.ts`
Expected: FAIL — `./local-date` cannot be resolved.

- [ ] **Step 3: Implement the three functions in `local-date.ts`**

Plain TypeScript, no Angular. Pad with `String(n).padStart(2, '0')`; `localDateKeyToDate` splits the key on `-` and calls `new Date(year, month - 1, day)`; `isLocalDateKey` is `typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)`. Add a one-line comment on `toLocalDateKey` saying why it must not use `toISOString()`.

- [ ] **Step 4: Run the spec to verify it passes**

Run: `npm test -- --watch=false --include src/app/habits/local-date.spec.ts`
Expected: PASS, 6 tests.

- [ ] **Step 5: Commit**

```bash
git add src/app/habits/local-date.ts src/app/habits/local-date.spec.ts
git commit -m "feat(habits): add local date key helpers"
```

### Task 2 [SampleRepoAIDLC_FE]: Saved format version 2 with version-1 migration

**Files:**
- Modify: `src/app/habits/habit.ts`, `src/app/habits/habit-storage.ts`, `src/app/habits/habit-store.ts` (`add()` only)
- Modify (fixtures and tests): `src/app/habits/habit-storage.spec.ts`, `src/app/habits/habit-store.spec.ts`, `src/app/habits/habit-row.spec.ts`, `src/app/habits/habits-page.spec.ts`

**Interfaces:**
- Consumes: `isLocalDateKey(value: unknown): value is string` from Task 1.
- Produces:
  - `interface Habit { id: string; name: string; createdAt: string; completedDates: string[] }` (`completedDates` documented as unique local date keys in the order they were checked).
  - `STORAGE_VERSION = 2` (exported, as before). `loadHabits(storage: Storage, now: Date): Habit[]` and `saveHabits(storage: Storage, habits: readonly Habit[], now: Date): boolean` keep their signatures; `saveHabits` always writes version 2.
  - `HabitStore.add()` creates habits with `completedDates: []`.

The `Habit` type change makes every `Habit` literal in the specs a compile error, so this task also updates those fixtures; the whole suite must compile and pass at the end of it.

- [ ] **Step 1: Update `habit-storage.spec.ts` with the new expectations**

Change `HABIT` to `{ id: 'h1', name: 'Drink water', createdAt: '2026-12-01T08:00:00.000Z', completedDates: ['2026-12-17'] }`, the `stored()` default to `version: 2`, the saved-format test to expect `version: 2`, and the `['wrong version', stored({ version: 2 })]` row to `stored({ version: 3 })`. Add an `OLD_HABIT = { id: 'h1', name: 'Drink water', createdAt: HABIT.createdAt }` (no dates), then add:

```ts
  it('loads version-1 data with an empty completedDates on every habit', () => {
    const storage = createMemoryStorage();
    const read = { ...OLD_HABIT, id: 'h2', name: 'Read', createdAt: '2026-12-02T08:00:00.000Z' };
    storage.setItem(STORAGE_KEY, stored({ version: 1, habits: [OLD_HABIT, read] }));
    expect(loadHabits(storage, NOW)).toEqual([
      { ...OLD_HABIT, completedDates: [] },
      { ...read, completedDates: [] },
    ]);
  });

  it('still clears version-1 data that is older than 365 days', () => {
    const storage = createMemoryStorage();
    const lastUsedAt = new Date(NOW.getTime() - EXPIRY_DAYS * DAY_IN_MS - 1).toISOString();
    storage.setItem(STORAGE_KEY, stored({ version: 1, habits: [OLD_HABIT], lastUsedAt }));
    expect(loadHabits(storage, NOW)).toEqual([]);
    expect(storage.getItem(STORAGE_KEY)).toBeNull();
  });
```

and extend the `it.each` unreadable table with: `['version 2 without completedDates', stored({ habits: [OLD_HABIT] })]`, `['completedDates not an array', stored({ habits: [{ ...HABIT, completedDates: 'x' }] })]`, `['a non-date entry in completedDates', stored({ habits: [{ ...HABIT, completedDates: ['2026-1-8'] }] })]`.

- [ ] **Step 2: Add the `add()` test to `habit-store.spec.ts`**

In `'adds a trimmed habit, exposes it and saves it'` add `expect(habit.completedDates).toEqual([]);`.

- [ ] **Step 3: Update the other fixtures**

`habit-row.spec.ts`: `HABIT` gets `completedDates: []`. `habits-page.spec.ts`: the `habit(name)` helper returns a `Habit` (import the type) with `completedDates: []`. `habit-store.spec.ts`: the literal in `'re-saves at start-up so the 365-day clock restarts'` gets `completedDates: []`.

- [ ] **Step 4: Run the whole suite to verify it fails**

Run: `npm test -- --watch=false`
Expected: FAIL — type errors on `completedDates` (not on `Habit` yet) and the version-2 expectations.

- [ ] **Step 5: Implement `Habit.completedDates`, the version-2 storage and `add()`**

`habit.ts`: add `completedDates: string[]`. `habit-storage.ts`: set `STORAGE_VERSION = 2`; keep an unexported `LEGACY_VERSION = 1`. Validate the shared fields (`id`, `name` non-empty, `createdAt`) in one function; for version 2 also require `Array.isArray(completedDates) && completedDates.every(isLocalDateKey)`; for version 1 accept habits without `completedDates` and map each to `{ ...habit, completedDates: [] }`. `readStoredData` returns the already-migrated habits, so `loadHabits` (expiry check, removal of the key) is otherwise unchanged and expiry applies to migrated data. Anything else still falls through to the existing `console.warn('Saved habit data was ignored')` and `null`. `habit-store.ts`: the habit literal in `add()` gets `completedDates: []`.

- [ ] **Step 6: Run the whole suite to verify it passes**

Run: `npm test -- --watch=false`
Expected: PASS (all existing and new tests).

- [ ] **Step 7: Commit**

```bash
git add src/app/habits
git commit -m "feat(habits): save completed dates per habit in storage version 2"
```

### Task 3 [SampleRepoAIDLC_FE]: `HabitStore` check-off methods

**Files:**
- Modify: `src/app/habits/habit-store.ts`
- Test: `src/app/habits/habit-store.spec.ts`

**Interfaces:**
- Consumes: `toLocalDateKey` (Task 1); `Habit.completedDates`, `loadHabits`, `saveHabits` (Task 2).
- Produces, on `HabitStore`:
  - `readonly today: Signal<string>` — `toLocalDateKey(new Date())` taken once when the store is created, read-only (`signal(...).asReadonly()`).
  - `isDoneToday(habit: Habit): boolean` — `habit.completedDates.includes(this.today())`.
  - `setDoneToday(id: string, isDone: boolean): void` — when `isDone` and the date isn't there, appends `today()`; when `!isDone`, removes every entry equal to `today()`; replaces only that habit's record (other habits keep the same objects), calls the existing private `save()`, which sets `saveFailed`. An unknown `id` changes nothing and saves nothing.

- [ ] **Step 1: Write the failing tests**

Inside the existing top-level `describe('HabitStore', …)` (its `beforeEach` already starts fake timers), add a nested block that moves the fake clock to a local-time day:

```ts
  describe('checking habits off for today', () => {
    const DAY_1 = new Date(2026, 11, 18, 9, 0);
    const DAY_2 = new Date(2026, 11, 19, 9, 0);

    function storeWith(storage: Storage, ...names: string[]): HabitStore {
      const store = createStore(storage);
      names.forEach((name) => store.add(name));
      return store;
    }

    beforeEach(() => vi.setSystemTime(DAY_1));

    it('sets today to the local date key when the store is created', () => {
      expect(createStore(createMemoryStorage()).today()).toBe('2026-12-18');
    });

    it('ticks a habit for today and saves it (AC1)', () => {
      const storage = createMemoryStorage();
      const store = storeWith(storage, 'Drink water');
      store.setDoneToday(store.habits()[0].id, true);
      expect(store.isDoneToday(store.habits()[0])).toBe(true);
      expect(loadHabits(storage, DAY_1)[0].completedDates).toEqual(['2026-12-18']);
    });

    it('unticks a habit for today and saves it (AC2)', () => {
      const storage = createMemoryStorage();
      const store = storeWith(storage, 'Drink water');
      const { id } = store.habits()[0];
      store.setDoneToday(id, true);
      store.setDoneToday(id, false);
      expect(store.isDoneToday(store.habits()[0])).toBe(false);
      expect(loadHabits(storage, DAY_1)[0].completedDates).toEqual([]);
    });

    it('stores the date once when a habit is ticked twice', () => {
      const store = storeWith(createMemoryStorage(), 'Drink water');
      const { id } = store.habits()[0];
      store.setDoneToday(id, true);
      store.setDoneToday(id, true);
      expect(store.habits()[0].completedDates).toEqual(['2026-12-18']);
    });

    it('leaves the other habits untouched when one is ticked (AC5)', () => {
      const store = storeWith(createMemoryStorage(), 'Drink water', 'Read');
      const [first, second] = store.habits();
      store.setDoneToday(first.id, true);
      expect(store.habits()[1]).toBe(second);
      expect(store.isDoneToday(store.habits()[1])).toBe(false);
    });

    it('still shows a habit as done after a reload (AC3)', () => {
      const storage = createMemoryStorage();
      const store = storeWith(storage, 'Drink water');
      store.setDoneToday(store.habits()[0].id, true);
      TestBed.resetTestingModule();
      const reloaded = createStore(storage);
      expect(reloaded.isDoneToday(reloaded.habits()[0])).toBe(true);
    });

    it('shows a new day as not done but keeps yesterday stored (AC4)', () => {
      const storage = createMemoryStorage();
      const store = storeWith(storage, 'Drink water');
      store.setDoneToday(store.habits()[0].id, true);
      TestBed.resetTestingModule();
      vi.setSystemTime(DAY_2);
      const nextDay = createStore(storage);
      expect(nextDay.today()).toBe('2026-12-19');
      expect(nextDay.isDoneToday(nextDay.habits()[0])).toBe(false);
      expect(loadHabits(storage, DAY_2)[0].completedDates).toEqual(['2026-12-18']);
    });

    it('keeps recording for the page-load date when the page stays open past midnight', () => {
      const store = storeWith(createMemoryStorage(), 'Drink water');
      vi.setSystemTime(DAY_2);
      expect(store.today()).toBe('2026-12-18');
      store.setDoneToday(store.habits()[0].id, true);
      expect(store.habits()[0].completedDates).toEqual(['2026-12-18']);
    });

    it('removes every trace of a deleted habit’s dates from storage (AC6)', () => {
      const storage = createMemoryStorage();
      const store = storeWith(storage, 'Drink water', 'Read');
      store.setDoneToday(store.habits()[0].id, true);
      store.remove(store.habits()[0].id);
      expect(storage.getItem(STORAGE_KEY)).not.toContain('2026-12-18');
    });

    it('does nothing for an unknown id', () => {
      const storage = createMemoryStorage();
      const store = storeWith(storage, 'Drink water');
      const before = { habits: store.habits(), raw: storage.getItem(STORAGE_KEY) };
      store.setDoneToday('missing', true);
      expect(store.habits()).toBe(before.habits);
      expect(storage.getItem(STORAGE_KEY)).toBe(before.raw);
    });

    it('unticks fully when today is listed twice in the saved data', () => {
      const storage = createMemoryStorage();
      const twice = { id: 'h1', name: 'Drink water', createdAt: DAY_1.toISOString() };
      saveHabits(storage, [{ ...twice, completedDates: ['2026-12-18', '2026-12-18'] }], DAY_1);
      const store = createStore(storage);
      store.setDoneToday('h1', false);
      expect(store.isDoneToday(store.habits()[0])).toBe(false);
    });

    it('keeps the tick on screen and reports a failed save', () => {
      const storage = createMemoryStorage();
      const store = storeWith(storage, 'Drink water');
      storage.shouldFailWrites = true;
      store.setDoneToday(store.habits()[0].id, true);
      expect(store.isDoneToday(store.habits()[0])).toBe(true);
      expect(store.saveFailed()).toBe(true);
    });

    it('migrates version-1 data at start-up and saves it back as version 2', () => {
      const storage = createMemoryStorage();
      const old = { id: 'h1', name: 'Drink water', createdAt: DAY_1.toISOString() };
      storage.setItem(
        STORAGE_KEY,
        JSON.stringify({ version: 1, lastUsedAt: DAY_1.toISOString(), habits: [old] }),
      );
      const store = createStore(storage);
      expect(store.habits()).toEqual([{ ...old, completedDates: [] }]);
      expect(JSON.parse(storage.getItem(STORAGE_KEY)!).version).toBe(2);
    });
  });
```

- [ ] **Step 2: Run the spec to verify it fails**

Run: `npm test -- --watch=false --include src/app/habits/habit-store.spec.ts`
Expected: FAIL — `today`, `isDoneToday` and `setDoneToday` do not exist.

- [ ] **Step 3: Implement `today`, `isDoneToday` and `setDoneToday` in `habit-store.ts`**

Follow the signatures above. Build the new list with `habits.map((habit) => habit.id === id ? { ...habit, completedDates: next } : habit)` so only the target record is replaced; return early (no update, no save) when no habit has that `id`. Do not change `remove()`.

- [ ] **Step 4: Run the spec to verify it passes**

Run: `npm test -- --watch=false --include src/app/habits/habit-store.spec.ts`
Expected: PASS, including the existing store tests.

- [ ] **Step 5: Commit**

```bash
git add src/app/habits/habit-store.ts src/app/habits/habit-store.spec.ts
git commit -m "feat(habits): add today and done-today methods to HabitStore"
```

### Task 4 [SampleRepoAIDLC_FE]: "Done today" checkbox in each row, wired through the page

**Files:**
- Modify: `src/app/habits/habit-row.ts`, `src/app/habits/habit-row.html`, `src/app/habits/habits-page.html`
- Test: `src/app/habits/habit-row.spec.ts`, `src/app/habits/habits-page.spec.ts`

**Interfaces:**
- Consumes: `HabitStore.isDoneToday(habit: Habit): boolean` and `HabitStore.setDoneToday(id: string, isDone: boolean): void` (Task 3); `toLocalDateKey` (Task 1, tests only).
- Produces: on `HabitRow`, `readonly isDone = input.required<boolean>()` and `readonly doneChange = output<boolean>()`. `HabitsPage` binds `[isDone]="store.isDoneToday(habit)"` and `(doneChange)="store.setDoneToday(habit.id, $event)"` on each `<app-habit-row>`. The row's `isDone` is required, so the page must be wired in this same task for the app to compile.

- [ ] **Step 1: Write the failing row tests in `habit-row.spec.ts`**

Change `createRow` to `createRow(habit: Habit = HABIT, isDone = false)` and set both inputs (`fixture.componentRef.setInput('isDone', isDone)`). Add helpers `checkbox(fixture)` (`querySelector('input[type="checkbox"]')`) and `nameElement(fixture)` (the `span` whose trimmed text is the habit name), then:

```ts
  it('has a checkbox named "Done today: <name>" that is unticked when not done', async () => {
    const checkboxEl = checkbox(await createRow());
    expect(checkboxEl.getAttribute('aria-label')).toBe('Done today: Drink water');
    expect(checkboxEl.checked).toBe(false);
  });

  it('shows the checkbox ticked when the habit is done', async () => {
    expect(checkbox(await createRow(HABIT, true)).checked).toBe(true);
  });

  it('emits doneChange true and then false as the box is clicked', async () => {
    const fixture = await createRow();
    const emitted = vi.fn();
    fixture.componentInstance.doneChange.subscribe(emitted);
    checkbox(fixture).click();
    checkbox(fixture).click();
    expect(emitted).toHaveBeenNthCalledWith(1, true);
    expect(emitted).toHaveBeenNthCalledWith(2, false);
  });

  it('greys the name with a line through it only when done', async () => {
    const notDone = nameElement(await createRow());
    expect(notDone.classList.contains('line-through')).toBe(false);
    const done = nameElement(await createRow(HABIT, true));
    expect(done.classList.contains('line-through')).toBe(true);
    expect(done.classList.contains('text-gray-500')).toBe(true);
  });
```

- [ ] **Step 2: Write the failing page tests in `habits-page.spec.ts`**

Add a `describe('checking off habits', …)` whose `beforeEach` calls `vi.setSystemTime(new Date(2026, 11, 18, 9, 0))` (Date only, no fake timers, so `whenStable` keeps working) and whose `afterEach` calls `vi.useRealTimers()`. Add a helper `rowCheckbox(fixture, habitName)` (the checkbox inside the `li` that contains the name) and seed done habits with `saveHabits(storage, [{ ...habit('Drink water'), completedDates: ['2026-12-18'] }], new Date())` through `createPage`'s `prepare` callback. Tests:

- ticking "Drink water" ticks only its box, leaving "Read" unticked (AC1, AC5), and `loadHabits(storage, new Date())` shows `['2026-12-18']` for it;
- clicking it again unticks it and saves `[]` (AC2);
- a habit saved with today's date opens ticked (AC3 at page level);
- with `storage.shouldFailWrites = true` set after the page is created, ticking shows the `[role="alert"]` save-failed message and the box stays ticked;
- focus stays on the checkbox after ticking: append `fixture.nativeElement` to `document.body`, `focus()` then `click()` the box, `await fixture.whenStable()`, expect `document.activeElement` to be that same checkbox element, and remove the element afterwards.

- [ ] **Step 3: Run both specs to verify they fail**

Run: `npm test -- --watch=false --include src/app/habits/habit-row.spec.ts --include src/app/habits/habits-page.spec.ts`
Expected: FAIL — no checkbox exists, `isDone` is not an input.

- [ ] **Step 4: Implement the row and wire the page**

`habit-row.ts`: add the `isDone` input and `doneChange` output above. `habit-row.html`: replace the name `<span>` with a wrapper `<div class="flex min-w-0 items-center gap-2">` holding, in order, a native `<input #doneBox type="checkbox" [checked]="isDone()" [attr.aria-label]="'Done today: ' + habit().name" (change)="doneChange.emit(doneBox.checked)" />` and the name `<span class="break-words" [class]="isDone() ? 'line-through text-gray-500' : ''">{{ habit().name }}</span>` (full class strings as literals so Tailwind generates them; name still interpolated only). Leave the delete button and its confirmation exactly as they are. `habits-page.html`: add the two bindings to `<app-habit-row>`.

- [ ] **Step 5: Run the whole suite and lint to verify they pass**

Run: `npm test -- --watch=false`, then `npm run lint`
Expected: PASS for both (the existing delete, focus and HTML-name tests still pass).

- [ ] **Step 6: Commit**

```bash
git add src/app/habits/habit-row.ts src/app/habits/habit-row.html src/app/habits/habits-page.html src/app/habits/habit-row.spec.ts src/app/habits/habits-page.spec.ts
git commit -m "feat(habits): add a done-today checkbox to each habit row"
```

### Task 5 [SampleRepoAIDLC_FE]: Today's date on the page, README and final checks

**Files:**
- Modify: `src/app/habits/habits-page.ts`, `src/app/habits/habits-page.html`, `README.md`
- Test: `src/app/habits/habits-page.spec.ts`

**Interfaces:**
- Consumes: `HabitStore.today: Signal<string>` (Task 3); `localDateKeyToDate(key: string): Date` (Task 1).
- Produces: `HabitsPage` imports `DatePipe` from `@angular/common` and has `protected readonly todayDate = computed(() => localDateKeyToDate(this.store.today()))`; the template shows `<p>Today: {{ todayDate() | date: 'fullDate' }}</p>` directly under the `<h1>`.

- [ ] **Step 1: Write the failing page test**

In the `checking off habits` block from Task 4 (clock fixed to local 2026-12-18) add:

```ts
    it('shows today’s date in full under the heading', async () => {
      const { fixture } = await createPage([]);
      expect(fixture.nativeElement.textContent).toContain('Today: Friday, December 18, 2026');
    });
```

- [ ] **Step 2: Run the spec to verify it fails**

Run: `npm test -- --watch=false --include src/app/habits/habits-page.spec.ts`
Expected: FAIL — the text "Today: Friday, December 18, 2026" is not on the page.

- [ ] **Step 3: Implement the date line and update the README**

Add `DatePipe` to the component's `imports`, add `todayDate`, and add the `<p>` under the `<h1>` in `habits-page.html` (use the same text size as other body text; no new classes beyond Tailwind utilities). In `README.md`, change the intro to mention ticking habits off for today, and add to "About your data": check-offs are saved with each habit (by your device's local date) and are deleted together with it.

- [ ] **Step 4: Run every check**

Run: `npm test -- --watch=false`, `npm run lint`, `npm run build`, `npx prettier --check .`
Expected: all four pass. If Prettier reports files, run `npx prettier --write` on exactly those files and re-run the check.

- [ ] **Step 5: Commit**

```bash
git add src/app/habits/habits-page.ts src/app/habits/habits-page.html src/app/habits/habits-page.spec.ts README.md
git commit -m "feat(habits): show today's date on the habits page"
```
