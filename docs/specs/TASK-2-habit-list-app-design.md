# Habit list app — design

## Summary for product

**What the customer can do**
- Open a small habit-tracking app in their browser and see their list of habits.
- Add a habit by typing its name and pressing Add (or Enter).
- Delete a habit, after confirming they really want to.

**What they'll see**
- A single page titled "Habits" with a name box and an Add button, and the list of habits below it, in the order they were added.
- With no habits yet: "No habits yet. Add your first habit above to get started."
- After adding, the new habit appears at the bottom of the list, and the name box empties, ready for the next one.
- Each habit has a Delete button. Pressing it turns that row into "Delete "Drink water"? Yes / No". Yes removes the habit; No puts the row back as it was.
- If the browser won't let the app save, a message says: "Couldn't save your habits in this browser — changes will be lost on reload."

**Rules and limits**
- Spaces at the start and end of a name are ignored.
- A name can't be empty: "Please enter a habit name."
- A name can't repeat one already in the list, ignoring upper/lower case: "You're already tracking "Drink water"."
- A name can be at most 100 characters: "Habit names can be at most 100 characters."
- An error message disappears as soon as the person starts typing again.
- Habits are kept in this browser only, and are still there after a reload.
- If the app isn't opened for 365 days, the saved habits are cleared. Every visit restarts that 365-day clock.
- Clearing the browser's data removes all habits.
- Everything works by keyboard, and messages are read out by screen readers.

**Not included**
- Checking habits off, streaks and the calendar view (separate stories).
- Renaming, reordering, categories, colours or icons.
- Accounts, logins, a server, or syncing between devices.
- Reminders or notifications.

**Decisions that affect the product**
- Duplicate habit names are blocked, not allowed.
- Deleting is confirmed inside the habit's own row, not in a pop-up window.
- Saved habits are cleared after a year without opening the app.
- Habit names are limited to 100 characters.

## Context

This is the first story of a learning project for practicing Claude Code: a small Angular app for tracking daily habits. This story sets up the app itself and lets a person add, see and delete habits, saved in the browser's localStorage. Later stories add checking habits off, streaks and a calendar heatmap on top of the same data.

The repo, `SampleRepoAIDLC_FE`, holds only a README today, so the app is created from scratch with the Angular CLI. The ticket asks for simple, readable code: small components, plain TypeScript, no state-management library and no UI component library, and the Angular CLI's default test setup.

## Repos

| Order | Repo | What changes | Stack |
|---|---|---|---|
| 1 | SampleRepoAIDLC_FE | New Angular app: habit list page (add with validation, inline-confirmed delete, localStorage persistence with a 365-day inactivity expiry), unit tests, README | `.` → Angular |

## Decisions made during design

| Decision | Choice | Why |
|---|---|---|
| Stack | Org stack `frontend/angular` at the repo root | Named by the ticket; chosen by the human |
| Duplicate names | Blocked, compared after trimming and ignoring case | Human's choice (the ticket's open question) |
| Delete confirmation | Inline "Delete "<name>"? Yes / No" in the row | Human's choice over the native `confirm()` dialog |
| Browser-storage expiry (WEB-55) | Cleared when not used for more than 365 days; each visit resets the clock | Meets WEB-55 without affecting normal use; human's choice |
| Structure | `HabitStore` service + plain storage and validation modules + three small components (approach A) | Small, testable pieces in the stack's shape; keeps the next stories cheap. Human's choice |
| Name length limit | 100 characters | Keeps rows readable; my call, accepted with the behaviour section |
| List order | Order added, newest last | Simplest stable order; my call, accepted |
| Focus | Name box keeps focus after adding; focus returns to the row's Delete button after No | Keyboard flow; my call, accepted |
| Unreadable saved data | Treated as no habits | Nothing safe to show; my call, accepted |
| Save failure | Change kept on screen, message shown, no crash | Person sees the risk; my call, accepted |
| Routing | None in this story; `App` shows the habits page directly | One page only |
| Styling | Tailwind CSS 4, utility classes (ANG-14) | Org stack rule; a styling utility, not a UI component library, so consistent with the ticket's constraint |

## Architecture

A single-page Angular 22 app, standalone and zoneless (no `zone.js`), every component `OnPush`. State lives in signals inside one root service, `HabitStore`, which is the only code that reads or writes browser storage. Storage access goes through a plain TypeScript module (`habit-storage.ts`) that knows the stored format and the expiry rule; name validation is a plain function (`habit-name.ts`), per ANG-04. Components only read the store's signals and call its methods.

```
App ── HabitsPage ──┬── AddHabitForm ──► HabitStore.add(rawName)
                    ├── HabitRow × n ──► (deleteConfirmed) ─► HabitStore.remove(id)
                    └── reads HabitStore.habits / saveFailed
HabitStore ──► validateHabitName (habit-name.ts)
           ──► loadHabits / saveHabits (habit-storage.ts) ──► Storage (InjectionToken, default localStorage)
```

There is no backend, so the stack's API-client rules (ANG-05, ANG-06, ANG-07) don't apply to this story.

Tooling per the org stack: Node 24 LTS, Angular 22 CLI, TypeScript `~6.0` with `"strict": true` and `strictTemplates: true`, npm with a committed `package-lock.json`, angular-eslint (`npm run lint`), the generated Prettier config, Vitest through `ng test`, Tailwind CSS 4 through `@tailwindcss/postcss`.

## Components

All under `src/app/habits/`, file names without a `.component` suffix, each test next to its code.

- **`habit.ts`** — the `Habit` type: `{ id: string; name: string; createdAt: string }`. `id` from `crypto.randomUUID()`, `createdAt` an ISO 8601 timestamp.
- **`habit-name.ts`** — `MAX_HABIT_NAME_LENGTH = 100` and `validateHabitName(rawName: string, existingNames: readonly string[])`, returning `{ ok: true, name: string }` (the trimmed name) or `{ ok: false, error: HabitNameError }` with `HabitNameError = 'required' | 'duplicate' | 'too-long'`. Checks in this order: required (empty after trimming), too-long (trimmed length > 100), duplicate (trimmed, case-insensitive match against `existingNames`).
- **`habit-storage.ts`** — the stored format and expiry, no Angular:
  - `STORAGE_KEY = 'habit-tracker'`, `STORAGE_VERSION = 1`, `EXPIRY_DAYS = 365`.
  - `loadHabits(storage: Storage, now: Date): Habit[]` — returns `[]` when the key is missing, the value isn't valid JSON, or it doesn't have the expected shape (wrong `version`, `habits` not an array of valid habits, `lastUsedAt` not a date). When `now` is more than 365 days after `lastUsedAt`, removes the key and returns `[]`. A `storage.getItem` that throws is treated as missing.
  - `saveHabits(storage: Storage, habits: readonly Habit[], now: Date): boolean` — writes `{ "version": 1, "lastUsedAt": now ISO, "habits": [...] }`; returns `false` instead of throwing when the write fails (blocked storage, quota).
- **`habit-store.ts`** — `HabitStore`, `@Injectable({ providedIn: 'root' })`:
  - `HABIT_STORAGE = new InjectionToken<Storage>(…, { factory: () => localStorage })`, obtained with `inject()` so tests provide an in-memory fake.
  - Read-only signals `habits: Signal<readonly Habit[]>` and `saveFailed: Signal<boolean>`.
  - On creation: `loadHabits`, then, when the list isn't empty, `saveHabits` straight back — this is what resets the 365-day clock on every visit.
  - `add(rawName: string)` — validates against the current names; on success appends a new `Habit` and saves; returns the validation result so the form can show the error.
  - `remove(id: string)` — removes that habit and saves.
  - Every save sets `saveFailed` from the result.
- **`habits-page.ts` / `.html`** — heading "Habits", the form, then either the list of `habit-row`s (in stored order) or the empty-state message, and the save-failed message when `saveFailed()` is true.
- **`add-habit-form.ts` / `.html`** — a labelled text input and an Add button in a form (Enter submits). Calls `HabitStore.add`; on success clears the input and keeps focus on it; on failure shows the error's message in an `aria-live` region. Typing clears the error. The messages:
  - `required` → "Please enter a habit name."
  - `duplicate` → "You're already tracking "<trimmed name>"."
  - `too-long` → "Habit names can be at most 100 characters."
- **`habit-row.ts` / `.html`** — input `habit`, output `deleteConfirmed`. Local signal `isConfirming`. Shows the name (interpolation only, ANG-10) and a Delete button; while confirming, shows "Delete "<name>"? Yes / No". Yes emits `deleteConfirmed`; No sets `isConfirming` back to false and returns focus to the Delete button.
- **`App`** (`src/app/app.ts`) — renders `habits-page`; no routes are added in this story.
- **`README.md`** — prerequisites (Node 24 LTS, npm), install (`npm ci`), run (`npm start` / `ng serve`), test (`npm test`), lint, format check and build.

## Interfaces

None between repos — only `SampleRepoAIDLC_FE` is touched, and the app calls no backend.

The one persisted format, owned by `habit-storage.ts`, is what later stories must read and extend:

```json
{
  "version": 1,
  "lastUsedAt": "2026-12-17T12:00:00.000Z",
  "habits": [
    { "id": "3f1c…", "name": "Drink water", "createdAt": "2026-12-17T12:00:00.000Z" }
  ]
}
```

stored under the localStorage key `habit-tracker`. The check-off story must keep each habit's history inside that habit's record (or keyed by its `id` and removed in `HabitStore.remove`), so deleting a habit also deletes its history, and must bump `version` with a migration if it changes the shape.

## Data flow

- **Start:** `HabitStore` is created → `loadHabits(storage, now)` → expired or unreadable data gives `[]` (expired data is also removed) → non-empty list is saved straight back with the new `lastUsedAt`.
- **Add:** form submit → `HabitStore.add(raw)` → `validateHabitName` → on success, new habit appended to the `habits` signal → `saveHabits` → `saveFailed` updated → the list re-renders; on failure the form shows the message and nothing changes.
- **Delete:** Delete → row shows Yes/No → Yes → `deleteConfirmed` → page calls `HabitStore.remove(id)` → signal updated → `saveHabits`. No → row returns to normal; nothing is saved.
- **Reload:** the same start flow reads back what was last saved.

## Error handling

- Invalid names never throw: they're a validation result, shown as a message in an `aria-live` region.
- A failed save never throws or loses the on-screen state: `saveFailed` becomes true and the page shows "Couldn't save your habits in this browser — changes will be lost on reload." It becomes false again after the next successful save.
- Unreadable, wrong-shape or wrong-version stored data, or a read that throws, is treated as no habits; a `console.warn` notes that saved data was ignored (no habit names in the log).
- Expired data is removed on load, silently, as the product rule says.
- No `[innerHTML]` and no `bypassSecurityTrust*`; habit names are rendered with interpolation only (ANG-10, WEB-30).
- Only habit names and timestamps are stored — no secrets, tokens or PII (WEB-52, WEB-53).

## Testing

All through `ng test` (Vitest with jsdom, `@angular/build:unit-test`), using an in-memory `Storage` fake provided through `HABIT_STORAGE` and a fake clock (`vi.useFakeTimers` / `vi.setSystemTime`); no test touches the real `localStorage` or depends on another test.

- **`habit-name.spec.ts`** — valid name is trimmed; empty and spaces-only → `required`; 100 characters allowed, 101 → `too-long`; same name with different case or surrounding spaces → `duplicate`; required takes precedence over the others.
- **`habit-storage.spec.ts`** — save then load round-trips; missing key, invalid JSON, wrong version and wrong shape → `[]`; a throwing `getItem` → `[]`; `lastUsedAt` 365 days ago → kept, just over 365 days → `[]` and the key removed; a throwing `setItem` → `saveHabits` returns `false`.
- **`habit-store.spec.ts`** — add appends and persists; invalid and duplicate names add nothing; remove deletes and persists; a fresh store on the same storage sees the same habits (AC5) and not a removed one (AC6); start-up re-saves a non-empty list with a new `lastUsedAt`; a failing save sets `saveFailed`.
- **`habits-page.spec.ts`** — empty state shown with no habits (AC2); list shown otherwise; save-failed message shown when the store reports it.
- **`add-habit-form.spec.ts`** — entering "Drink water" and submitting shows it in the list (AC3) and clears the input; empty/spaces-only shows "Please enter a habit name." and adds nothing (AC4); duplicate and too-long messages; typing clears the message.
- **`habit-row.spec.ts`** — Delete shows the Yes/No prompt with the name; Yes emits `deleteConfirmed` (AC6); No hides the prompt, emits nothing and returns focus to Delete (AC7).
- **`app.spec.ts`** — the app renders the habits page (AC1).
- **Checks before a PR** (ANG-11, ANG-12): `npm test`, `npm run lint`, `npm run build` and `npx prettier --check .` all pass. AC1 is also checked by hand: fresh clone, `npm ci`, `npm start`, the page shows.

## Out of scope

- Checking habits off, streaks, the calendar heatmap.
- Renaming, reordering, categories, colours, icons.
- Any backend, HTTP client, user accounts, login, or syncing between devices.
- Reminders or notifications.
- Routing beyond the single page.
- Encrypting stored data (habit names aren't sensitive data under WEB-53/WEB-54).
